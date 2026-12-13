import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "tarvo_studio";
const PAYLOAD = "tarvo-studio-v1";

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function expectedToken() {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return createHmac("sha256", password).update(PAYLOAD).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function passwordMatches(input: string) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || typeof input !== "string") return false;
  return safeEqual(input, password);
}

export async function isAdmin() {
  const expected = expectedToken();
  if (!expected) return false;
  const store = await cookies();
  const value = store.get(ADMIN_COOKIE)?.value;
  return Boolean(value && safeEqual(value, expected));
}

export function adminCookie() {
  const token = expectedToken();
  if (!token) return null;
  return {
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
