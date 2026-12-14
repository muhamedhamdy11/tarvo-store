/**
 * Owner alerts via ntfy (https://ntfy.sh) — free push notifications with
 * no account: subscribe to a private random topic in the ntfy app, set
 * NTFY_TOPIC, and every admin notification also lands as a phone push.
 * Failures are logged and never break the triggering request.
 */
export async function sendOwnerNtfy(text: string): Promise<void> {
  const topic = process.env.NTFY_TOPIC?.trim();
  if (!topic) return;

  try {
    const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      body: text.slice(0, 1000),
      headers: {
        Title: "TARVO Alert",
        Priority: "high",
      },
    });
    if (!res.ok) {
      console.error("[ntfy] send failed", res.status);
    }
  } catch (error) {
    console.error("[ntfy] send error", error);
  }
}
