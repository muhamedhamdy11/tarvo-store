import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Local-development image delivery.
 *
 * `next start` only serves files that existed in public/ at build time, so
 * uploads written by lib/media/storage.ts (dev fallback) need this tiny
 * runtime reader. In production images live in Supabase Storage and this
 * route is never hit.
 */
const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const { path: parts } = await ctx.params;
  const root = path.join(process.cwd(), "public", "media", "uploads");
  const file = path.resolve(root, ...(parts ?? []));
  if (!file.startsWith(path.resolve(root) + path.sep)) {
    return new NextResponse("Not found", { status: 404 });
  }
  try {
    const bytes = await readFile(file);
    const ext = file.split(".").pop()?.toLowerCase() ?? "";
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
