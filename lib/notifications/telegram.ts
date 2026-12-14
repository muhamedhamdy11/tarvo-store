/**
 * Owner alerts over Telegram (free Bot API, no business verification).
 * Active when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set.
 * Failures are logged and never break the triggering request.
 */
export async function sendOwnerTelegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 3900) }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[telegram] send failed", res.status, detail.slice(0, 300));
    }
  } catch (error) {
    console.error("[telegram] send error", error);
  }
}
