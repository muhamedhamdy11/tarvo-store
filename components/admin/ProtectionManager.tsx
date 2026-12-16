"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ProtectionConfig } from "@/lib/data";
import { cx, formatEGP } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";

const C = {
  ar: {
    studio: "الاستوديو — الحماية والملخص اليومي",
    title: "حماية الأوردرات والملخص اليومي",
    subtitle:
      "محرك الحماية بيراقب كل أوردر جديد ويعلّم اللي محتاج مراجعة، والقائمة السوداء بترفض الأوردر قبل ما يتسجل أصلًا. والملخص اليومي بيبعتلك كل يوم بالأوردرات والمرتجعات والكاش اللي عند شركة الشحن والمخزون اللي قرب يخلص.",
    loading: "جاري تحميل الإعدادات…",
    loadError: "تعذّر تحميل الإعدادات — حدّث الصفحة وجرّب تاني.",
    saveError: "مقدرناش نحفظ — جرّب تاني.",
    saved: "اتحفظ ✓",
    save: "حفظ",
    ordersLink: "الأوردرات",
    settlementLink: "تسويات الشحن",
    storeLink: "المتجر",
    signOut: "تسجيل الخروج",
    invalidNumber: "اكتب أرقام صحيحة (صفر أو أكتر).",
    invalidEmail: "اكتب إيميل صحيح أو سيب الخانة فاضية.",
    statsTitle: "آخر الأرقام",
    statFlagged: "أوردرات عليها تنبيه",
    statHigh: "منها محتاج مكالمة",
    statReturns: "مرتجعات مسجّلة",
    statLostValue: "قيمة المرتجعات",
    statRate: "نسبة المرتجعات",
    statTopReasons: "أكتر أسباب الرجوع",
    rulesTitle: "قواعد الحماية",
    rulesHint:
      "المحرك بيشتغل تلقائيًا مع كل أوردر جديد. الأوردر الخطر مش بيتمنع — بيتعلّم ويتوصلك تنبيه فوري، إلا القائمة السوداء بترفض الأوردر خالص.",
    enabled: "تشغيل قواعد الحماية الذكية",
    enabledHint: "لما يوقف، الحماية الذكية (الحدود وكشف التكرار) بتقف، لكن القائمة السوداء تفضل شغالة.",
    firstOrderCap: "أقصى مبلغ لأول أوردر كاش (ج.م)",
    firstOrderCapHint: "عميل جديد (مفيش له أوردرات قبل كده) لو طلب كاش بأكتر من المبلغ ده، الأوردر يتعلّم للمراجعة. صفر = بدون حد.",
    highValue: "أوردر كاش كبير من (ج.م)",
    highValueHint: "أي أوردر كاش بالمبلغ ده أو أكتر يتعلّم عشان تكلم العميل تتأكد قبل الشحن. صفر = مقفول.",
    repeatWindow: "مدة مراقبة التكرار (أيام)",
    repeatWindowHint: "خلال كام يوم نحسب الأوردرات المتكررة لنفس الموبايل أو الإيميل.",
    repeatThreshold: "عدد الأوردرات اللي يعلّم تكرار",
    repeatThresholdHint: "لو العميل عمل العدد ده من الأوردرات خلال المدة، الأوردر يتعلّم «أوردرات متكررة».",
    blacklist: "القائمة السوداء (موبايل أو إيميل)",
    blacklistHint:
      "اكتب كل موبايل أو إيميل في سطر لوحده. أي أوردر جديد بنفس الموبايل أو الإيميل بيترفض تلقائيًا قبل ما يتسجل. ده بيشتغل دايمًا حتى لو المحرك الذكي متوقف.",
    blacklistPlaceholder: "مثال:\n01012345678\nname@example.com",
    saveRules: "حفظ قواعد الحماية",
    digestTitle: "الملخص اليومي",
    digestHint:
      "ملخص قصير عن النهارده: أوردرات، مرتجعات ورفض، كاش محصّل ومستحق عند شركة الشحن، مخزون قرب يخلص، وأوردرات عليها تنبيه. بيتبعت تلقائيًا مرة كل يوم بالليل (٩ مساءً بتوقيت القاهرة) + زرار إرسال فوري.",
    digestEmail: "إيميل استقبال الملخص",
    digestEmailHint: "سيبه فاضي عشان يتبعت على إيميل تنبيهات الأوردرات (ORDER_NOTIFY_EMAIL) اللي في إعدادات الموقع.",
    saveDigest: "حفظ إيميل الملخص",
    channels: "قنوات الإرسال",
    channelEmail: "الإيميل",
    channelWhatsApp: "واتساب المالك",
    channelCron: "الجدولة التلقائية (Vercel Cron)",
    ready: "جاهز",
    off: "مش متظبط",
    previewTitle: "معاينة الرسالة الحالية",
    previewBtn: "تحديث المعاينة",
    sendNow: "ابعت الملخص دلوقتي",
    sending: "جاري الإرسال…",
    sentOk: (parts: string) => `اتبعت ✓ — ${parts}`,
    noChannels: "مفيش قناة إرسال متظبطة. ظبّط الإيميل أو واتساب المالك الأول.",
    emailSent: (to: string) => `إيميل لـ ${to}`,
    emailFailed: "الإيميل مااتبعتش",
    waSent: "واتساب المالك",
    waFailed: "واتساب المالك مااتبعتش",
    disabledNote: "محرك الحماية الذكي متوقف حاليًا — القائمة السوداء بس هي اللي شغالة.",
    enabledNote: "محرك الحماية الذكي شغال ✓",
  },
  en: {
    studio: "Studio — Protection & daily digest",
    title: "Order protection & daily digest",
    subtitle:
      "The protection engine checks every new order and flags anything worth a quick look, while the blacklist refuses orders before they are saved at all. The daily digest sends you today's orders, returns, cash with the courier, low stock and flagged orders every evening.",
    loading: "Loading settings…",
    loadError: "Could not load settings — refresh and try again.",
    saveError: "Couldn't save — try again.",
    saved: "Saved ✓",
    save: "Save",
    ordersLink: "Orders",
    settlementLink: "COD settlement",
    storeLink: "Store",
    signOut: "Sign out",
    invalidNumber: "Enter valid numbers (zero or more).",
    invalidEmail: "Enter a valid email or leave the field empty.",
    statsTitle: "Latest numbers",
    statFlagged: "Flagged orders",
    statHigh: "Need a call",
    statReturns: "Returns logged",
    statLostValue: "Returned value",
    statRate: "Return rate",
    statTopReasons: "Top return reasons",
    rulesTitle: "Protection rules",
    rulesHint:
      "The engine runs automatically on every new order. Risky orders still go through but get flagged and alert you instantly — only the blacklist refuses an order outright.",
    enabled: "Enable smart protection rules",
    enabledHint: "When off, smart rules (caps and repeat detection) pause, while the blacklist keeps working.",
    firstOrderCap: "Max amount for a first COD order (EGP)",
    firstOrderCapHint: "A new customer (no previous orders) ordering COD above this amount gets flagged for review. Zero = no cap.",
    highValue: "High-value COD order from (EGP)",
    highValueHint: "Any COD order at or above this amount gets flagged so you can call the customer before shipping. Zero = off.",
    repeatWindow: "Repeat window (days)",
    repeatWindowHint: "How many days to count repeated orders from the same phone or email.",
    repeatThreshold: "Orders that trigger a repeat flag",
    repeatThresholdHint: "If the customer places this many orders within the window, the order is flagged as a repeat.",
    blacklist: "Blacklist (phone or email)",
    blacklistHint:
      "Write one phone or email per line. Any new order with that phone or email is refused automatically before it is saved. This always works, even when smart rules are off.",
    blacklistPlaceholder: "Example:\n01012345678\nname@example.com",
    saveRules: "Save protection rules",
    digestTitle: "Daily digest",
    digestHint:
      "A short summary of today: orders, returns and refusals, cash collected vs still with the courier, low stock and flagged orders. Sent automatically once every evening (9pm Cairo time) plus a send-now button.",
    digestEmail: "Digest email",
    digestEmailHint: "Leave empty to send to the order notification email (ORDER_NOTIFY_EMAIL) in site settings.",
    saveDigest: "Save digest email",
    channels: "Delivery channels",
    channelEmail: "Email",
    channelWhatsApp: "Owner WhatsApp",
    channelCron: "Automatic schedule (Vercel Cron)",
    ready: "Ready",
    off: "Not configured",
    previewTitle: "Current message preview",
    previewBtn: "Refresh preview",
    sendNow: "Send digest now",
    sending: "Sending…",
    sentOk: (parts: string) => `Sent ✓ — ${parts}`,
    noChannels: "No delivery channel is configured yet. Set up email or owner WhatsApp first.",
    emailSent: (to: string) => `email to ${to}`,
    emailFailed: "email not sent",
    waSent: "owner WhatsApp",
    waFailed: "owner WhatsApp not sent",
    disabledNote: "Smart protection is currently off — only the blacklist is active.",
    enabledNote: "Smart protection is active ✓",
  },
} as const;

type Stats = {
  flaggedCount: number;
  highRiskCount: number;
  returns: {
    totalReturned: number;
    lostValue: number;
    byReason: Array<{ reason: string; count: number; value: number }>;
    decidedOrders: number;
    returnRatePct: number;
  };
};

type DigestPreview = {
  text?: string;
  emailTo?: string;
  emailConfigured?: boolean;
  whatsappConfigured?: boolean;
  cronConfigured?: boolean;
};

type SendResult = {
  ok?: boolean;
  email?: { to: string; sent: boolean; configured: boolean };
  whatsapp?: { sent: boolean; configured: boolean };
};

const smallBtn =
  "rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/75 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";
const primaryBtn =
  "rounded-full bg-bone px-4 py-2 text-[9.5px] tracking-[0.12em] text-ink uppercase transition hover:bg-sand disabled:opacity-40";

function parseList(value: string): string[] {
  return value
    .split(/[\n,;]+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function numOrNull(value: string): number | null {
  const n = Number(value.trim());
  if (value.trim() === "" || !Number.isFinite(n) || n < 0 || n > 1_000_000) return null;
  return Math.round(n);
}

export function ProtectionManager({
  reasonLabels,
}: {
  reasonLabels: Record<string, string>;
}) {
  const { lang } = useLang();
  const c = C[lang === "en" ? "en" : "ar"];

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [protection, setProtection] = useState<ProtectionConfig | null>(null);
  const [blacklistText, setBlacklistText] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [savingRules, setSavingRules] = useState(false);
  const [savedRules, setSavedRules] = useState(false);

  const [digestEmail, setDigestEmail] = useState("");
  const [preview, setPreview] = useState<DigestPreview>({});
  const [previewText, setPreviewText] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [savingDigest, setSavingDigest] = useState(false);
  const [savedDigest, setSavedDigest] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [sendError, setSendError] = useState("");

  const loadPreview = async () => {
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/admin/digest");
      const data = (await res.json().catch(() => null)) as
        | (DigestPreview & { ok?: boolean; text?: string })
        | null;
      if (res.ok && data?.ok) {
        setPreviewText(data.text ?? "");
        setPreview({
          emailTo: data.emailTo,
          emailConfigured: data.emailConfigured,
          whatsappConfigured: data.whatsappConfigured,
          cronConfigured: data.cronConfigured,
        });
      }
    } catch {
      /* preview is optional */
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/admin/protection");
        const data = (await res.json().catch(() => null)) as
          | {
              ok?: boolean;
              protection?: ProtectionConfig;
              digestEmail?: string;
              stats?: Stats;
            }
          | null;
        if (!alive) return;
        if (!res.ok || !data?.ok || !data.protection) {
          setError(c.loadError);
          return;
        }
        setProtection(data.protection);
        setBlacklistText((data.protection.blacklist ?? []).join("\n"));
        setDigestEmail(data.digestEmail ?? "");
        setStats(data.stats ?? null);
      } catch {
        if (alive) setError(c.loadError);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    void loadPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveRules = async () => {
    if (!protection) return;
    setError("");
    const firstOrderCodCap = numOrNull(String(protection.firstOrderCodCap));
    const highValueCod = numOrNull(String(protection.highValueCod));
    const repeatWindowDays = numOrNull(String(protection.repeatWindowDays));
    const repeatThreshold = numOrNull(String(protection.repeatThreshold));
    if (
      firstOrderCodCap === null ||
      highValueCod === null ||
      repeatWindowDays === null ||
      repeatThreshold === null ||
      repeatWindowDays < 1 ||
      repeatThreshold < 2
    ) {
      setError(
        c.invalidNumber +
          (lang === "ar" ? " (مدة المراقبة يوم واحد على الأقل، وعدد التكرار اتنين على الأقل)." : " (window is at least 1 day, repeat threshold at least 2).")
      );
      return;
    }
    setSavingRules(true);
    try {
      const res = await fetch("/api/admin/protection", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          protection: {
            ...protection,
            firstOrderCodCap,
            highValueCod,
            repeatWindowDays,
            repeatThreshold,
            blacklist: parseList(blacklistText),
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; protection?: ProtectionConfig }
        | null;
      if (!res.ok || !data?.ok || !data.protection) throw new Error("save failed");
      setProtection(data.protection);
      setBlacklistText((data.protection.blacklist ?? []).join("\n"));
      setSavedRules(true);
      window.setTimeout(() => setSavedRules(false), 2200);
    } catch {
      setError(c.saveError);
    } finally {
      setSavingRules(false);
    }
  };

  const saveDigest = async () => {
    setError("");
    const email = digestEmail.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setError(c.invalidEmail);
      return;
    }
    setSavingDigest(true);
    try {
      const res = await fetch("/api/admin/protection", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ digestEmail: email }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; digestEmail?: string }
        | null;
      if (!res.ok || !data?.ok) throw new Error("save failed");
      setDigestEmail(data.digestEmail ?? "");
      setSavedDigest(true);
      window.setTimeout(() => setSavedDigest(false), 2200);
      void loadPreview();
    } catch {
      setError(c.saveError);
    } finally {
      setSavingDigest(false);
    }
  };

  const sendNow = async () => {
    setSending(true);
    setSendError("");
    setSendMessage("");
    try {
      const res = await fetch("/api/admin/digest", { method: "POST" });
      const data = (await res.json().catch(() => null)) as SendResult | null;
      if (!res.ok || !data?.ok) throw new Error("send failed");
      const parts: string[] = [];
      if (data.email?.sent && data.email.to) parts.push(c.emailSent(data.email.to));
      else if (!data.email?.configured) parts.push(`${c.channelEmail}: ${c.off}`);
      else parts.push(c.emailFailed);
      if (data.whatsapp?.sent) parts.push(c.waSent);
      else if (!data.whatsapp?.configured) parts.push(`${c.channelWhatsApp}: ${c.off}`);
      else parts.push(c.waFailed);
      if (!data.email?.sent && !data.whatsapp?.sent) {
        setSendError(c.noChannels);
      } else {
        setSendMessage(c.sentOk(parts.join(" · ")));
      }
    } catch {
      setSendError(c.saveError);
    } finally {
      setSending(false);
    }
  };

  const setNum = (key: keyof ProtectionConfig, value: string) => {
    if (!protection) return;
    setProtection({ ...protection, [key]: value === "" ? 0 : Number(value) });
  };

  const channelChip = (label: string, ready: boolean) => (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px]",
        ready ? "border-sand/45 text-sand" : "border-bone/15 text-bone/60"
      )}
    >
      <span
        className={cx(
          "inline-block h-1.5 w-1.5 rounded-full",
          ready ? "bg-sand" : "bg-bone/30"
        )}
      />
      {label}: {ready ? c.ready : c.off}
    </span>
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-bone/10 pb-6">
        <div>
          <p className="eyebrow">
            <span className="dot-live" />
            {c.studio}
          </p>
          <h1 className="display mt-3 text-[clamp(2rem,5vw,3.6rem)]">{c.title}</h1>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-bone/70">
            {c.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/orders"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.ordersLink}
          </Link>
          <Link
            href="/admin/settlements"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.settlementLink}
          </Link>
          <NotificationsBell lang={lang === "en" ? "en" : "ar"} />
          <AdminLogout label={c.signOut} />
        </div>
      </div>

      {loading ? (
        <p className="mt-8 text-[12px] text-bone/60">{c.loading}</p>
      ) : !protection ? (
        <p className="mt-8 text-[12px] text-[#e0a08c]">{error || c.loadError}</p>
      ) : (
        <>
          {error && (
            <p className="mt-5 rounded-[3px] border border-[#e0a08c]/40 bg-[#e0a08c]/[0.06] px-4 py-3 text-[11.5px] text-[#e0a08c]">
              {error}
            </p>
          )}

          {stats && (
            <section className="mt-7">
              <p className="text-[9px] tracking-[0.18em] text-bone/60 uppercase">
                {c.statsTitle}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                  <p className="text-[10px] text-bone/60">{c.statFlagged}</p>
                  <p className="num mt-2 text-[26px] leading-none text-bone tabular-nums">
                    {stats.flaggedCount}
                  </p>
                </div>
                <div className="rounded-[3px] border border-[#e0a08c]/35 bg-[#e0a08c]/[0.05] p-4">
                  <p className="text-[10px] text-bone/60">{c.statHigh}</p>
                  <p className="num mt-2 text-[26px] leading-none text-[#e0a08c] tabular-nums">
                    {stats.highRiskCount}
                  </p>
                </div>
                <div className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                  <p className="text-[10px] text-bone/60">{c.statReturns}</p>
                  <p className="num mt-2 text-[26px] leading-none text-bone tabular-nums">
                    {stats.returns.totalReturned}
                  </p>
                  <p className="mt-2 text-[10.5px] text-bone/60">
                    {c.statRate}: {stats.returns.returnRatePct}%
                  </p>
                </div>
                <div className="rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-4">
                  <p className="text-[10px] text-bone/60">{c.statLostValue}</p>
                  <p className="num mt-2 text-[22px] leading-none text-bone tabular-nums">
                    {formatEGP(stats.returns.lostValue, lang === "en" ? "en" : "ar")}
                  </p>
                  {stats.returns.byReason.length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {stats.returns.byReason.slice(0, 3).map((r) => (
                        <li
                          key={r.reason}
                          className="flex items-center justify-between gap-2 text-[10.5px] text-bone/65"
                        >
                          <span>{reasonLabels[r.reason] ?? r.reason}</span>
                          <span className="num tabular-nums text-bone/80">{r.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="display text-[17px]">{c.rulesTitle}</h2>
                <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-bone/65">
                  {c.rulesHint}
                </p>
              </div>
              <span
                className={cx(
                  "rounded-full border px-3 py-1.5 text-[10px]",
                  protection.enabled
                    ? "border-sand/45 text-sand"
                    : "border-[#e0a08c]/45 text-[#e0a08c]"
                )}
              >
                {protection.enabled ? c.enabledNote : c.disabledNote}
              </span>
            </div>

            <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-[3px] border border-bone/12 bg-ink/50 px-4 py-3">
              <input
                type="checkbox"
                checked={protection.enabled}
                onChange={(e) =>
                  setProtection({ ...protection, enabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#c9ad8b]"
              />
              <span>
                <span className="block text-[12px] text-bone/85">{c.enabled}</span>
                <span className="mt-0.5 block text-[10.5px] leading-relaxed text-bone/60">
                  {c.enabledHint}
                </span>
              </span>
            </label>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">{c.firstOrderCap}</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  dir="ltr"
                  value={protection.firstOrderCodCap}
                  onChange={(e) => setNum("firstOrderCodCap", e.target.value)}
                  className="field num text-left tabular-nums"
                />
                <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                  {c.firstOrderCapHint}
                </span>
              </label>
              <label className="block">
                <span className="field-label">{c.highValue}</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  dir="ltr"
                  value={protection.highValueCod}
                  onChange={(e) => setNum("highValueCod", e.target.value)}
                  className="field num text-left tabular-nums"
                />
                <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                  {c.highValueHint}
                </span>
              </label>
              <label className="block">
                <span className="field-label">{c.repeatWindow}</span>
                <input
                  type="number"
                  min={1}
                  max={90}
                  dir="ltr"
                  value={protection.repeatWindowDays}
                  onChange={(e) => setNum("repeatWindowDays", e.target.value)}
                  className="field num text-left tabular-nums"
                />
                <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                  {c.repeatWindowHint}
                </span>
              </label>
              <label className="block">
                <span className="field-label">{c.repeatThreshold}</span>
                <input
                  type="number"
                  min={2}
                  max={20}
                  dir="ltr"
                  value={protection.repeatThreshold}
                  onChange={(e) => setNum("repeatThreshold", e.target.value)}
                  className="field num text-left tabular-nums"
                />
                <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                  {c.repeatThresholdHint}
                </span>
              </label>
            </div>

            <label className="mt-5 block">
              <span className="field-label">{c.blacklist}</span>
              <textarea
                rows={4}
                dir="ltr"
                value={blacklistText}
                onChange={(e) => setBlacklistText(e.target.value)}
                placeholder={c.blacklistPlaceholder}
                className="field w-full resize-y text-left"
              />
              <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                {c.blacklistHint}
              </span>
            </label>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={savingRules}
                onClick={() => void saveRules()}
                className={cx(primaryBtn, savedRules && "bg-sand")}
              >
                {savedRules ? c.saved : savingRules ? "…" : c.saveRules}
              </button>
            </div>
          </section>

          <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
            <h2 className="display text-[17px]">{c.digestTitle}</h2>
            <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-bone/65">
              {c.digestHint}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {channelChip(c.channelEmail, Boolean(preview.emailConfigured))}
              {channelChip(c.channelWhatsApp, Boolean(preview.whatsappConfigured))}
              {channelChip(c.channelCron, Boolean(preview.cronConfigured))}
            </div>

            <label className="mt-5 block max-w-xl">
              <span className="field-label">{c.digestEmail}</span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  dir="ltr"
                  value={digestEmail}
                  onChange={(e) => setDigestEmail(e.target.value)}
                  placeholder={preview.emailTo || "owner@example.com"}
                  className="field min-w-[220px] flex-1 text-left"
                  autoComplete="email"
                />
                <button
                  type="button"
                  disabled={savingDigest}
                  onClick={() => void saveDigest()}
                  className={smallBtn}
                >
                  {savedDigest ? c.saved : savingDigest ? "…" : c.saveDigest}
                </button>
              </div>
              <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                {c.digestEmailHint}
              </span>
            </label>

            <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-start">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[9px] tracking-[0.18em] text-bone/60 uppercase">
                    {c.previewTitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadPreview()}
                    disabled={previewLoading}
                    className="text-[10px] text-bone/65 underline underline-offset-4 transition hover:text-bone disabled:opacity-40"
                  >
                    {c.previewBtn}
                  </button>
                </div>
                <pre
                  dir="rtl"
                  className="mt-2 max-h-[300px] overflow-auto rounded-[3px] border border-bone/12 bg-ink/60 p-4 font-[inherit] text-[11.5px] leading-[1.9] whitespace-pre-wrap text-bone/80"
                >
                  {previewText || "…"}
                </pre>
              </div>
              <div>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendNow()}
                  className={primaryBtn}
                >
                  {sending ? c.sending : c.sendNow}
                </button>
                {sendMessage && (
                  <p className="mt-3 max-w-[260px] text-[11px] leading-relaxed text-sand">
                    {sendMessage}
                  </p>
                )}
                {sendError && (
                  <p className="mt-3 max-w-[260px] text-[11px] leading-relaxed text-[#e0a08c]">
                    {sendError}
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
