/**
 * Owner alerts over WhatsApp — two senders, no Meta app required for the
 * CallMeBot path:
 *
 * 1. Meta WhatsApp Cloud API (official) when WHATSAPP_TOKEN +
 *    WHATSAPP_PHONE_NUMBER_ID are set.
 * 2. CallMeBot (unofficial bridge) when CALLMEBOT_API_KEY is set: the owner
 *    activates it once by WhatsApp-ing the activation sentence to
 *    CallMeBot's number, receives an API key, and messages are sent via a
 *    simple GET request. Personal/low-volume use only.
 *
 * Failures are logged and never break the triggering request.
 */

async function sendViaMeta(text: string, token: string, phoneId: string, to: string): Promise<boolean> {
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
    console.error("[whatsapp] meta send failed", res.status, detail.slice(0, 300));
    return false;
  }
  return true;
}

async function sendViaCallMeBot(text: string, apiKey: string, to: string): Promise<boolean> {
  const url =
    `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(to)}` +
    `&text=${encodeURIComponent(text.slice(0, 1000))}` +
    `&apikey=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error("[whatsapp] callmebot send failed", res.status);
    return false;
  }
  return true;
}

export function whatsappConfigured(): boolean {
  const hasMeta = Boolean(
    process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
  const hasCallMeBot = Boolean(process.env.CALLMEBOT_API_KEY?.trim());
  return hasMeta || hasCallMeBot;
}

export async function sendOwnerWhatsApp(text: string): Promise<boolean> {
  const to = (process.env.WHATSAPP_OWNER_NUMBER || "201104436579").replace(/\D/g, "");
  if (!to) return false;

  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (token && phoneId) {
    return sendViaMeta(text, token, phoneId, to).catch((e) => {
      console.error("[whatsapp] meta send error", e);
      return false;
    });
  }

  const callMeBotKey = process.env.CALLMEBOT_API_KEY?.trim();
  if (callMeBotKey) {
    return sendViaCallMeBot(text, callMeBotKey, to).catch((e) => {
      console.error("[whatsapp] callmebot send error", e);
      return false;
    });
  }
  return false;
}
