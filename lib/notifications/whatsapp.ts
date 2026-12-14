/**
 * WhatsApp owner alerts via the Meta WhatsApp Cloud API.
 *
 * Active only when WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set in
 * the environment (Vercel project settings). The recipient defaults to the
 * store owner's number and can be overridden with WHATSAPP_OWNER_NUMBER.
 * Failures are logged and never break the triggering request.
 *
 * Note: free-form text messages require an open 24-hour customer-service
 * window; outside it Meta requires a pre-approved template message. The
 * token/phone setup lives in the Meta developer dashboard.
 */
export async function sendOwnerWhatsApp(text: string): Promise<void> {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneId) return;

  const to = (process.env.WHATSAPP_OWNER_NUMBER || "201281816515").replace(/\D/g, "");
  if (!to) return;

  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to,
        type: "text",
        text: { body: text.slice(0, 1000) },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[whatsapp] send failed", res.status, detail.slice(0, 300));
    }
  } catch (error) {
    console.error("[whatsapp] send error", error);
  }
}
