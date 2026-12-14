import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import { MAX_UPLOAD_BYTES, storeImage } from "@/lib/media/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin-only image upload for the catalog dashboard.
 * Multipart form: `file` + optional `folder` ("products/tee-01").
 */
export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ ok: false, code: "empty" }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ ok: false, code: "too_large" }, { status: 413 });
  }

  try {
    const stored = await storeImage({
      folder: form.get("folder"),
      contentType: file.type || "application/octet-stream",
      bytes: Buffer.from(await file.arrayBuffer()),
    });
    return NextResponse.json({
      ok: true,
      url: stored.url,
      path: stored.path,
      storage: stored.storage,
      bytes: file.size,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "upload failed";
    const code = message.includes("unsupported image type")
      ? "bad_type"
      : message.includes("too large")
        ? "too_large"
        : "storage";
    console.error("[media] upload failed", { code, message });
    return NextResponse.json({ ok: false, code }, { status: code === "bad_type" ? 415 : 500 });
  }
}
