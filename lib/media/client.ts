"use client";

/**
 * Browser-side image prep: resize to a sane web size and re-encode to WebP
 * (strips EXIF, phone shots drop from ~6 MB to ~300 KB), then upload to the
 * admin endpoint. Runs entirely before the request, so uploads stay fast on
 * mobile data.
 */

const MAX_EDGE = 1600;
const MAX_INPUT = 25 * 1024 * 1024;

export type MediaErrorCode =
  | "not_image"
  | "too_large"
  | "decode"
  | "unauthorized"
  | "bad_type"
  | "storage"
  | "network"
  | "server";

export class MediaError extends Error {
  code: MediaErrorCode;
  constructor(code: MediaErrorCode, message?: string) {
    super(message || code);
    this.code = code;
  }
}

type Decoded = {
  width: number;
  height: number;
  image: CanvasImageSource;
  release: () => void;
};

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return {
        width: bitmap.width,
        height: bitmap.height,
        image: bitmap,
        release: () => bitmap.close(),
      };
    } catch {
      // Safari/HEIC fall through to the <img> decoder below.
    }
  }
  const img = await decodeWithElement(file);
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    image: img,
    release: () => {},
  };
}

function decodeWithElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new MediaError("decode"));
    };
    img.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Resize + compress an image file. Returns a WebP (or JPEG fallback) File. */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new MediaError("not_image");
  if (file.size > MAX_INPUT) throw new MediaError("too_large");

  const source = await decode(file);
  const width = source.width;
  const height = source.height;
  if (!width || !height) throw new MediaError("decode");

  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new MediaError("decode");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
  source.release();

  let blob = await canvasBlob(canvas, "image/webp", 0.84);
  if (!blob) blob = await canvasBlob(canvas, "image/jpeg", 0.85);
  if (!blob) throw new MediaError("decode");

  // Second pass for unusually heavy frames.
  if (blob.size > 900 * 1024) {
    const lighter = await canvasBlob(canvas, blob.type, 0.72);
    if (lighter && lighter.size < blob.size) blob = lighter;
  }

  const ext = blob.type === "image/png" ? "png" : blob.type === "image/jpeg" ? "jpg" : "webp";
  return new File([blob], `upload.${ext}`, { type: blob.type });
}

export type UploadResult = { url: string; bytes: number; storage: string };

/** Compress then upload one image for a product folder. */
export async function uploadImage(
  file: File,
  folder: string,
  onStage?: (stage: "compress" | "upload") => void
): Promise<UploadResult> {
  onStage?.("compress");
  const prepared = await compressImage(file);
  onStage?.("upload");

  const form = new FormData();
  form.append("file", prepared);
  form.append("folder", folder);

  let res: Response;
  try {
    res = await fetch("/api/admin/upload", { method: "POST", body: form });
  } catch {
    throw new MediaError("network");
  }

  let data: { ok?: boolean; url?: string; bytes?: number; storage?: string; code?: string } = {};
  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new MediaError("server");
  }

  if (res.status === 401) throw new MediaError("unauthorized");
  if (!res.ok || !data.ok || !data.url) {
    const code = data.code;
    if (code === "too_large" || code === "bad_type" || code === "storage") {
      throw new MediaError(code);
    }
    throw new MediaError("server");
  }

  return {
    url: data.url,
    bytes: data.bytes ?? prepared.size,
    storage: data.storage ?? "supabase",
  };
}
