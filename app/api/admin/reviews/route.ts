import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/orders/auth";
import {
  deleteReview,
  listAllReviews,
  setReviewApproved,
} from "@/lib/reviews/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  const reviews = await listAllReviews();
  return NextResponse.json({ ok: true, reviews });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ ok: false, code: "unauthorized" }, { status: 401 });
  }
  let body: { id?: unknown; action?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; action?: unknown };
  } catch {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id || (body.action !== "approve" && body.action !== "unapprove" && body.action !== "delete")) {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }
  if (body.action === "delete") {
    await deleteReview(id);
  } else {
    await setReviewApproved(id, body.action === "approve");
  }
  return NextResponse.json({ ok: true, reviews: await listAllReviews() });
}
