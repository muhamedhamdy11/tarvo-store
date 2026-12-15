/**
 * Cloudflare Turnstile verification (server side) — env-gated prep.
 * Inert until TURNSTILE_SECRET_KEY is set: existing rate limits and
 * honeypots keep working exactly as before. Once the owner creates a
 * free Turnstile site (launch), set both keys and the public forms
 * (contact, newsletter) start challenging bots automatically.
 */
export async function verifyTurnstile(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token }),
        signal: AbortSignal.timeout(6000),
      }
    );
    const data = (await res.json().catch(() => null)) as {
      success?: boolean;
    } | null;
    return res.ok && data?.success === true;
  } catch (error) {
    console.error("[turnstile] verify failed", error);
    return false;
  }
}
