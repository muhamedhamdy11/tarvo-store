import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "tarvo_studio";
const PAYLOAD = "tarvo-studio-v1";
const SESSION_MS = 60 * 60 * 24 * 7 * 1000;

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function macFor(exp: number) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return null;
  return createHmac("sha256", password).update(`${PAYLOAD}.${exp}`).digest("hex");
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
  if (!adminConfigured()) return false;
  const store = await cookies();
  const value = store.get(ADMIN_COOKIE)?.value;
  if (!value) return false;
  const [expStr, mac] = value.split(".");
  const exp = Number(expStr);
  if (!exp || !mac || exp < Date.now()) return false;
  const expected = macFor(exp);
  return Boolean(expected && safeEqual(mac, expected));
}

export function adminCookie() {
  const exp = Date.now() + SESSION_MS;
  const mac = macFor(exp);
  if (!mac) return null;
  return {
    name: ADMIN_COOKIE,
    value: `${exp}.${mac}`,
    httpOnly: true,
    sameSite: "strict" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  };
}
