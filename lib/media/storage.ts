import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/**
 * Image storage for the admin dashboard.
 *
 * Production: Supabase Storage, public bucket (created automatically on the
 * first upload — no SQL, no dashboard clicks). Files are served straight from
 * Supabase's CDN, so they never eat Vercel bandwidth.
 *
 * Development (no Supabase env): files are written to public/media/uploads so
 * the whole flow can be tested locally.
 */

const RAW_URL = (
  process.env.SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  ""
).trim();
const SUPABASE_URL = RAW_URL.replace(/\/+$/, "");
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
const BUCKET = (process.env.MEDIA_BUCKET || "media").trim() || "media";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_INPUT_BYTES = 25 * 1024 * 1024;

/** Allowed image mime types → stored file extension. SVG is rejected on purpose. */
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

export const LOCAL_UPLOAD_PREFIX = "/media/uploads/";

export type StoredImage = {
  url: string;
  path: string;
  storage: "supabase" | "local";
};

export function storageConfigured(): boolean {
  return Boolean(SUPABASE_URL && SERVICE_KEY);
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    Authorization: `Bearer ${SERVICE_KEY}`,
    apikey: SERVICE_KEY,
    ...extra,
  };
}

/** "products/tee-01" → "products/tee-01"; strips anything unsafe. */
export function safeFolder(input: unknown): string {
  const raw = typeof input === "string" ? input.trim().slice(0, 120) : "";
  const parts = raw
    .split(/[\\/]+/)
    .map((p) =>
      p
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
    )
    .filter(Boolean)
    .slice(0, 2);
  return parts.length ? parts.join("/") : "products";
}

function objectName(ext: string): string {
  return `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}.${ext}`;
}

function publicUrl(objectPath: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${objectPath}`;
}

let bucketReady: Promise<void> | null = null;

/**
 * Make sure the public bucket exists. Runs once per server process (promise is
 * cached, and reset on failure so a later upload can retry).
 */
async function ensureBucket(): Promise<void> {
  if (!bucketReady) {
    bucketReady = (async () => {
      const info = await fetch(`${SUPABASE_URL}/storage/v1/bucket/${BUCKET}`, {
        headers: authHeaders(),
      });

      if (info.ok) {
        const data = (await info.json().catch(() => ({}))) as { public?: boolean };
        if (data.public === true) return;
        const update = await fetch(`${SUPABASE_URL}/storage/v1/bucket/${BUCKET}`, {
          method: "PUT",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ public: true }),
        });
        if (!update.ok) {
          throw new Error(`bucket update failed (${update.status})`);
        }
        return;
      }

      if (info.status !== 404) {
        throw new Error(`bucket lookup failed (${info.status})`);
      }

      const create = await fetch(`${SUPABASE_URL}/storage/v1/bucket`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          id: BUCKET,
          name: BUCKET,
          public: true,
          file_size_limit: MAX_UPLOAD_BYTES,
        }),
      });
      // 400/409 = already created by a concurrent request.
      if (!create.ok && create.status !== 400 && create.status !== 409) {
        const detail = await create.text().catch(() => "");
        throw new Error(`bucket create failed (${create.status}) ${detail.slice(0, 160)}`);
      }
    })().catch((error) => {
      bucketReady = null;
      throw error;
    });
  }
  return bucketReady;
}

async function storeInSupabase(
  objectPath: string,
  bytes: Buffer,
  contentType: string
): Promise<StoredImage> {
  await ensureBucket();
  const res = await fetch(
    `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectPath}`,
    {
      method: "POST",
      headers: authHeaders({
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-upsert": "true",
      }),
      body: new Uint8Array(bytes),
    }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`image upload failed (${res.status}) ${detail.slice(0, 160)}`);
  }
  return { url: publicUrl(objectPath), path: objectPath, storage: "supabase" };
}

async function storeLocally(objectPath: string, bytes: Buffer): Promise<StoredImage> {
  const root = path.join(process.cwd(), "public", "media", "uploads");
  const dest = path.resolve(root, objectPath);
  if (!dest.startsWith(path.resolve(root) + path.sep)) {
    throw new Error("invalid upload path");
  }
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return {
    url: `${LOCAL_UPLOAD_PREFIX}${objectPath}`,
    path: objectPath,
    storage: "local",
  };
}

/**
 * Shrink uploads before storage: cap the longest side at 1920px (well above
 * the ~700px the storefront ever displays, so images are never upscaled or
 * pixelated) and re-encode JPEG/WebP at quality 85. A typical 4 MB phone
 * photo lands around 300–600 KB. PNG/AVIF keep their format (resize only —
 * transparency preserved); GIFs pass through untouched so animation
 * survives. Any processing failure falls back to the original bytes —
 * compression must never break an upload.
 */
async function optimizeImage(
  bytes: Buffer,
  contentType: string
): Promise<{ bytes: Buffer; contentType: string; ext: string }> {
  const ext = IMAGE_TYPES[contentType];
  try {
    if (contentType === "image/gif") return { bytes, contentType, ext };
    const pipeline = sharp(bytes, { failOn: "none" })
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true });
    if (contentType === "image/jpeg") {
      const out = await pipeline.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      return { bytes: out, contentType: "image/jpeg", ext: "jpg" };
    }
    if (contentType === "image/webp") {
      const out = await pipeline.webp({ quality: 85 }).toBuffer();
      return { bytes: out, contentType: "image/webp", ext: "webp" };
    }
    const out = await pipeline.toBuffer();
    return { bytes: out, contentType, ext };
  } catch {
    return { bytes, contentType, ext };
  }
}

/** Validate + persist one image. Throws on unsupported type / bad size. */
export async function storeImage(input: {
  folder: unknown;
  contentType: string;
  bytes: Buffer;
}): Promise<StoredImage> {
  const contentType = input.contentType.toLowerCase().split(";")[0].trim();
  const ext = IMAGE_TYPES[contentType];
  if (!ext) throw new Error("unsupported image type");
  if (input.bytes.length === 0) throw new Error("empty file");
  if (input.bytes.length > MAX_UPLOAD_BYTES) throw new Error("file too large");

  // Verify the actual image format from the bytes themselves (Sharp
  // sniffs magic bytes) — never trust the client-declared content type.
  const EXPECTED_FORMAT: Record<string, string> = {
    "image/jpeg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/gif": "gif",
  };
  let detected: string | undefined;
  try {
    detected = (await sharp(input.bytes, { failOn: "none" }).metadata()).format;
  } catch {
    detected = undefined;
  }
  if (!detected || detected !== EXPECTED_FORMAT[contentType]) {
    throw new Error("unsupported image type");
  }

  const processed = await optimizeImage(input.bytes, contentType);
  const objectPath = `${safeFolder(input.folder)}/${objectName(processed.ext)}`;
  return storageConfigured()
    ? storeInSupabase(objectPath, processed.bytes, processed.contentType)
    : storeLocally(objectPath, processed.bytes);
}
