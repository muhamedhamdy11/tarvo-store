"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cx, formatEGP } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { AdminLogout } from "./AdminLogout";
import { NotificationsBell } from "./NotificationsBell";

const C = {
  ar: {
    studio: "الاستوديو — تسويات الشحن",
    title: "تسوية كشف شركة الشحن (الكاش)",
    subtitle:
      "الصق كشف شركة الشحن هنا (أو ارفع ملف CSV/Excel محفوظ CSV) وهنطابقه على أوردرات الكاش المتسلّمة عندنا: مين مطابق، مين فيه فرق في المبلغ، ومين لسه متحصّلش. راجع النتيجة وبعدين اعتمد التحصيل للمختار — بيتسجل في الخزنة/البنك تلقائيًا.",
    ordersLink: "الأوردرات",
    protectionLink: "الحماية والملخص",
    storeLink: "المتجر",
    signOut: "تسجيل الخروج",
    loadError: "تعذّر تحميل البيانات — حدّث الصفحة.",
    stepTitle: "١. كشف الشحن",
    stepHint:
      "الأفضل يكون فيه صف عناوين بأسماء واضحة زي: Order ID / Tracking / Collected / Amount / Fees. لو مفيش عناوين، هنقرأ رقم الأوردر TRV-… وأكبر مبلغ في السطر.",
    fileLabel: "ارفع ملف الكشف (CSV / TSV / TXT)",
    fileHint: "لو الكشف Excel: اعمل Save As → CSV UTF-8 ثم ارفعه.",
    pasteLabel: "أو الصق الكشف هنا",
    pastePlaceholder:
      "Order ID,Tracking,Collected,Fees,Date\nTRV-XXXXXXXXXX,1234567890,700,60,2026-12-15",
    accountLabel: "يتسجل التحصيل في حساب",
    reconcile: "راجع الكشف",
    reconciling: "جاري المطابقة…",
    clear: "مسح",
    emptyText: "الصق الكشف أو ارفع الملف الأول.",
    parseError: "مقدرناش نقرأ الكشف — اتأكد إنه CSV أو TSV نصي.",
    previewTitle: "٢. نتيجة المطابقة",
    heuristicNote:
      "مفيش صف عناوين واضح في الكشف، فاستخدمنا قراءة تقديرية (رقم الأوردر + أكبر مبلغ). راجع الأرقام كويس قبل ما تعتمد.",
    skippedNote: (n: number) => `${n} سطر اتخطّى (مش فيه رقم أوردر أو مبلغ).`,
    sumRows: "سطور في الكشف",
    sumMatched: "مطابق",
    sumCollectable: "جاهز للتحصيل",
    sumCollectableTotal: "إجمالي جاهز للتحصيل",
    sumDifferences: "فروقات مبلغ",
    sumDifferenceTotal: "صافي الفروق",
    sumNotFound: "مش موجود عندنا",
    sumNotFoundTotal: "إجماليهم في الكشف",
    sumAlready: "متحصّل قبل كده",
    sumNotDelivered: "لسه متسلّمش",
    sumNotCod: "مش كاش",
    sumNoAmount: "من غير مبلغ",
    sumStatementTotal: "إجمالي الكشف",
    colSelect: "اختيار",
    colOrder: "الأوردر / المرجع",
    colCustomer: "العميل",
    colAmount: "المبلغ في الكشف",
    colExpected: "المتوقع",
    colDiff: "الفرق",
    colStatus: "الحالة",
    statusMatch: "مطابق ✓",
    statusDifference: "فرق في المبلغ",
    statusAlready: "متحصّل قبل كده",
    statusNotCod: "مش أوردر كاش",
    statusNotDelivered: "لسه متسلّمش",
    statusNotFound: "مش موجود في الأوردرات",
    statusNoAmount: "مفيش مبلغ مقروء",
    noLines: "الكشف مفيهوش سطور مطابقة.",
    selectAll: "تحديد كل الجاهز",
    applyBtn: (n: number, total: string, account: string) =>
      `اعتمد تحصيل ${n} أوردر بإجمالي ${total} في «${account}»`,
    applyBtnNone: "اعتمد التحصيل للمختار",
    confirmTitle: (n: number, total: string, account: string) =>
      `تأكيد: هيتسجل ${n} أوردر بإجمالي ${total} كتحصيل في «${account}»؟`,
    confirmHint: "ده بيعمل قيد إيداع في الخزنة/البنك ويعلّم الأوردرات إنها اتحصّلت. منفعش يتكرر لنفس الأوردر.",
    confirmYes: "أيوا سجّل التحصيل",
    confirmNo: "رجوع",
    applying: "جاري التسجيل…",
    applyDone: (n: number, total: string) => `تم تسجيل ${n} أوردر بإجمالي ${total} ✓`,
    applyNone: "مفيش حاجة اتسجلت.",
    skippedLabel: (n: number) => `${n} أوردر اتخطّى`,
    applyError: "مقدرناش نسجل التحصيل — جرّب تاني.",
    outstandingTitle: "٣. كاش متسلّم لسه متحصّلش",
    outstandingHint:
      "أوردرات كاش حالتها «تم التوصيل» ولسه مالهاش تحصيل مسجّل — ودي اللي مش لاقيها في الكشف الحالي كمان. دي فلوس عند شركة الشحن لازم تتابعها.",
    outstandingTotal: "الإجمالي",
    outstandingEmpty: "مفيش كاش متأخر ✓ كل المتسلّم اتحصّل.",
    daysWaiting: (n: number) => (n === 0 ? "النهارده" : `من ${n} يوم`),
    colWaiting: "مستني",
    refresh: "تحديث",
  },
  en: {
    studio: "Studio — COD settlement",
    title: "Courier statement reconciliation (COD cash)",
    subtitle:
      "Paste the courier statement (or upload a CSV/TXT file) and we match it against our delivered COD orders: what matches, what differs in amount, and what is still uncollected. Review the result, then approve collections for the selected rows — they are recorded in your cash/bank account automatically.",
    ordersLink: "Orders",
    protectionLink: "Protection & digest",
    storeLink: "Store",
    signOut: "Sign out",
    loadError: "Could not load data — refresh the page.",
    stepTitle: "1. Courier statement",
    stepHint:
      "Best if it has a header row with clear names like Order ID / Tracking / Collected / Amount / Fees. Without headers we look for the TRV-… order id and the largest amount on the line.",
    fileLabel: "Upload statement file (CSV / TSV / TXT)",
    fileHint: "If it's Excel: Save As → CSV UTF-8, then upload.",
    pasteLabel: "Or paste the statement here",
    pastePlaceholder:
      "Order ID,Tracking,Collected,Fees,Date\nTRV-XXXXXXXXXX,1234567890,700,60,2026-12-15",
    accountLabel: "Record collections into account",
    reconcile: "Reconcile statement",
    reconciling: "Reconciling…",
    clear: "Clear",
    emptyText: "Paste the statement or upload the file first.",
    parseError: "Could not read the statement — make sure it's plain CSV or TSV.",
    previewTitle: "2. Reconciliation result",
    heuristicNote:
      "No clear header row was found, so we used a best-effort read (order id + largest amount). Check the figures before approving.",
    skippedNote: (n: number) => `${n} line(s) skipped (no order id or amount).`,
    sumRows: "Statement lines",
    sumMatched: "Matched",
    sumCollectable: "Ready to collect",
    sumCollectableTotal: "Ready total",
    sumDifferences: "Amount differences",
    sumDifferenceTotal: "Net differences",
    sumNotFound: "Not found here",
    sumNotFoundTotal: "Their statement total",
    sumAlready: "Already collected",
    sumNotDelivered: "Not delivered yet",
    sumNotCod: "Not COD",
    sumNoAmount: "No amount",
    sumStatementTotal: "Statement total",
    colSelect: "Select",
    colOrder: "Order / reference",
    colCustomer: "Customer",
    colAmount: "Statement amount",
    colExpected: "Expected",
    colDiff: "Diff",
    colStatus: "Status",
    statusMatch: "Match ✓",
    statusDifference: "Amount differs",
    statusAlready: "Already collected",
    statusNotCod: "Not a COD order",
    statusNotDelivered: "Not delivered yet",
    statusNotFound: "Not found in orders",
    statusNoAmount: "No readable amount",
    noLines: "No lines to show.",
    selectAll: "Select all ready",
    applyBtn: (n: number, total: string, account: string) =>
      `Record ${n} order(s), ${total}, into “${account}”`,
    applyBtnNone: "Record collections for selected",
    confirmTitle: (n: number, total: string, account: string) =>
      `Confirm: record ${n} order(s), ${total}, as collected in “${account}”?`,
    confirmHint: "This adds a money-in entry to that account and marks the orders collected. It cannot be repeated for the same order.",
    confirmYes: "Yes, record collections",
    confirmNo: "Back",
    applying: "Recording…",
    applyDone: (n: number, total: string) => `Recorded ${n} order(s), ${total} ✓`,
    applyNone: "Nothing was recorded.",
    skippedLabel: (n: number) => `${n} skipped`,
    applyError: "Couldn't record collections — try again.",
    outstandingTitle: "3. Delivered COD not collected yet",
    outstandingHint:
      "COD orders marked delivered with no collection recorded — these are also missing from the current statement. That's money to chase with the courier.",
    outstandingTotal: "Total",
    outstandingEmpty: "No overdue COD ✓ every delivered order is collected.",
    daysWaiting: (n: number) => (n === 0 ? "today" : `${n} day(s) waiting`),
    colWaiting: "Waiting",
    refresh: "Refresh",
  },
} as const;

type Account = { id: string; name: string };

type Outstanding = {
  id: string;
  customer: string;
  phone: string;
  total: number;
  daysWaiting: number;
};

type ReconLine = {
  line: number;
  identifier: string;
  amount: number | null;
  status:
    | "match"
    | "difference"
    | "already_collected"
    | "not_cod"
    | "not_delivered"
    | "not_found"
    | "no_amount";
  orderId?: string;
  expected?: number;
  difference?: number;
  collectable: boolean;
  customer?: string;
};

type Reconciliation = {
  usedHeader: boolean;
  skippedRows: number;
  lines: ReconLine[];
  summary: {
    rows: number;
    matched: number;
    collectableCount: number;
    collectableTotal: number;
    differences: number;
    differenceTotal: number;
    alreadyCollected: number;
    notCod: number;
    notDelivered: number;
    notFound: number;
    notFoundTotal: number;
    noAmount: number;
    statementTotal: number;
  };
  outstanding: Outstanding[];
  outstandingTotal: number;
};

type ApplyResult = {
  ok?: boolean;
  appliedCount?: number;
  appliedTotal?: number;
  skipped?: Array<{ orderId: string; reason: string }>;
};

const smallBtn =
  "rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/75 uppercase transition hover:border-bone hover:text-bone disabled:opacity-30";
const primaryBtn =
  "rounded-full bg-bone px-4 py-2 text-[9.5px] tracking-[0.12em] text-ink uppercase transition hover:bg-sand disabled:opacity-40";

export function SettlementsManager() {
  const { lang } = useLang();
  const c = C[lang === "en" ? "en" : "ar"];
  const langKey = lang === "en" ? "en" : "ar";

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState("");
  const [outstanding, setOutstanding] = useState<Outstanding[]>([]);
  const [outstandingTotal, setOutstandingTotal] = useState(0);
  const [loadError, setLoadError] = useState("");

  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [recon, setRecon] = useState<Reconciliation | null>(null);
  const [reconciling, setReconciling] = useState(false);
  const [error, setError] = useState("");

  const [selected, setSelected] = useState<Record<string, number>>({});
  const [confirming, setConfirming] = useState(false);
  const [applying, setApplying] = useState(false);
  const [resultMessage, setResultMessage] = useState("");

  const selectedIds = useMemo(() => Object.keys(selected), [selected]);
  const selectedTotal = useMemo(
    () => Object.values(selected).reduce((n, v) => n + v, 0),
    [selected]
  );
  const currentAccount = accounts.find((a) => a.id === accountId) ?? accounts[0];

  const loadMeta = async () => {
    try {
      const res = await fetch("/api/admin/settlements");
      const data = (await res.json().catch(() => null)) as
        | {
            ok?: boolean;
            accounts?: Account[];
            outstanding?: Outstanding[];
            outstandingTotal?: number;
          }
        | null;
      if (!res.ok || !data?.ok) throw new Error("load failed");
      const list = data.accounts ?? [];
      setAccounts(list);
      setAccountId((cur) => (list.some((a) => a.id === cur) ? cur : list[0]?.id ?? ""));
      setOutstanding(data.outstanding ?? []);
      setOutstandingTotal(data.outstandingTotal ?? 0);
      setLoadError("");
    } catch {
      setLoadError(c.loadError);
    }
  };

  useEffect(() => {
    void loadMeta();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCollectable = (r: Reconciliation | null) => {
    if (!r) return;
    const next: Record<string, number> = {};
    for (const line of r.lines) {
      if (line.collectable && line.orderId && line.amount !== null) {
        next[line.orderId] = line.amount;
      }
    }
    setSelected(next);
    setConfirming(false);
  };

  const reconcile = async (rawText: string) => {
    const value = rawText.trim();
    if (!value) {
      setError(c.emptyText);
      return;
    }
    setReconciling(true);
    setError("");
    setConfirming(false);
    setResultMessage("");
    try {
      const res = await fetch("/api/admin/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: value }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; reconciliation?: Reconciliation }
        | null;
      if (!res.ok || !data?.ok || !data.reconciliation) throw new Error("parse failed");
      setRecon(null);
      setRecon(data.reconciliation);
      selectCollectable(data.reconciliation);
    } catch {
      setError(c.parseError);
    } finally {
      setReconciling(false);
    }
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    try {
      const content = await file.text();
      setText(content);
      void reconcile(content);
    } catch {
      setError(c.parseError);
    }
  };

  const clearAll = () => {
    setText("");
    setFileName("");
    setRecon(null);
    setSelected({});
    setConfirming(false);
    setError("");
    setResultMessage("");
  };

  const apply = async () => {
    if (selectedIds.length === 0) return;
    setApplying(true);
    setError("");
    setResultMessage("");
    try {
      const res = await fetch("/api/admin/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apply: true,
          orderIds: selectedIds,
          amounts: selected,
          accountId: accountId || undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as ApplyResult | null;
      if (!res.ok || !data?.ok) throw new Error("apply failed");
      const count = data.appliedCount ?? 0;
      const total = data.appliedTotal ?? 0;
      let doneMessage = "";
      if (count > 0) {
        const skippedNote =
          data.skipped && data.skipped.length > 0
            ? ` · ${c.skippedLabel(data.skipped.length)}`
            : "";
        doneMessage = c.applyDone(count, formatEGP(total, langKey)) + skippedNote;
      } else {
        doneMessage = c.applyNone;
      }
      setConfirming(false);
      await loadMeta();
      if (text.trim()) await reconcile(text);
      else setSelected({});
      setResultMessage(doneMessage);
    } catch {
      setError(c.applyError);
    } finally {
      setApplying(false);
    }
  };

  const toggle = (orderId: string, amount: number) => {
    setSelected((cur) => {
      const next = { ...cur };
      if (orderId in next) delete next[orderId];
      else next[orderId] = amount;
      return next;
    });
    setConfirming(false);
  };

  const statusLabel: Record<ReconLine["status"], string> = {
    match: c.statusMatch,
    difference: c.statusDifference,
    already_collected: c.statusAlready,
    not_cod: c.statusNotCod,
    not_delivered: c.statusNotDelivered,
    not_found: c.statusNotFound,
    no_amount: c.statusNoAmount,
  };

  const statusClass: Record<ReconLine["status"], string> = {
    match: "border-sand/45 text-sand",
    difference: "border-[#e0a08c]/45 text-[#e0a08c]",
    already_collected: "border-bone/20 text-bone/65",
    not_cod: "border-bone/20 text-bone/65",
    not_delivered: "border-bone/20 text-bone/65",
    not_found: "border-[#e0a08c]/45 text-[#e0a08c]",
    no_amount: "border-[#e0a08c]/45 text-[#e0a08c]",
  };

  const egp = (n: number) => formatEGP(n, langKey);
  const outstandingList = recon ? recon.outstanding : outstanding;
  const outstandingSum = recon ? recon.outstandingTotal : outstandingTotal;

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
            href="/admin/protection"
            className="rounded-full border border-bone/20 px-4 py-2 text-[9.5px] tracking-[0.14em] text-bone/70 uppercase transition hover:border-bone hover:text-bone"
          >
            {c.protectionLink}
          </Link>
          <NotificationsBell lang={langKey} />
          <AdminLogout label={c.signOut} />
        </div>
      </div>

      {(loadError || error) && (
        <p className="mt-5 rounded-[3px] border border-[#e0a08c]/40 bg-[#e0a08c]/[0.06] px-4 py-3 text-[11.5px] text-[#e0a08c]">
          {loadError || error}
        </p>
      )}

      <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
        <h2 className="display text-[17px]">{c.stepTitle}</h2>
        <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-bone/65">
          {c.stepHint}
        </p>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_280px]">
          <div>
            <label className="block">
              <span className="field-label">{c.fileLabel}</span>
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
                className="block w-full cursor-pointer rounded-[3px] border border-bone/15 bg-ink/50 px-3 py-2.5 text-[11.5px] text-bone/75 file:me-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-bone file:px-3.5 file:py-1.5 file:text-[10px] file:text-ink"
              />
              <span className="mt-1 block text-[10.5px] leading-relaxed text-bone/60">
                {fileName ? `${fileName} · ` : ""}
                {c.fileHint}
              </span>
            </label>
            <label className="mt-4 block">
              <span className="field-label">{c.pasteLabel}</span>
              <textarea
                rows={7}
                dir="ltr"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={c.pastePlaceholder}
                className="field w-full resize-y font-mono text-left text-[11px] leading-relaxed"
                spellCheck={false}
              />
            </label>
          </div>
          <div className="flex flex-col gap-4">
            <label className="block">
              <span className="field-label">{c.accountLabel}</span>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="field w-full appearance-none"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id} className="bg-ink">
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={reconciling}
                onClick={() => void reconcile(text)}
                className={primaryBtn}
              >
                {reconciling ? c.reconciling : c.reconcile}
              </button>
              <button type="button" onClick={clearAll} className={smallBtn}>
                {c.clear}
              </button>
            </div>
          </div>
        </div>
      </section>

      {resultMessage && (
        <p className="mt-5 rounded-[3px] border border-sand/45 bg-sand/[0.07] px-4 py-3 text-[11.5px] text-sand">
          {resultMessage}
        </p>
      )}

      {recon && (
        <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="display text-[17px]">{c.previewTitle}</h2>
            <span className="num text-[10.5px] text-bone/60 tabular-nums">
              {recon.summary.rows} {c.sumRows}
            </span>
          </div>

          {!recon.usedHeader && (
            <p className="mt-3 rounded-[3px] border border-[#e0a08c]/35 bg-[#e0a08c]/[0.05] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#e0a08c]">
              {c.heuristicNote}
            </p>
          )}
          {recon.skippedRows > 0 && (
            <p className="mt-2 text-[10.5px] text-bone/60">
              {c.skippedNote(recon.skippedRows)}
            </p>
          )}

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[3px] border border-sand/40 bg-sand/[0.06] p-4">
              <p className="text-[10px] text-bone/65">{c.sumCollectable}</p>
              <p className="num mt-1.5 text-[22px] leading-none text-sand tabular-nums">
                {recon.summary.collectableCount}
              </p>
              <p className="num mt-2 text-[11px] text-bone/75 tabular-nums">
                {egp(recon.summary.collectableTotal)}
              </p>
            </div>
            <div
              className={cx(
                "rounded-[3px] border p-4",
                recon.summary.differences > 0
                  ? "border-[#e0a08c]/40 bg-[#e0a08c]/[0.05]"
                  : "border-bone/12"
              )}
            >
              <p className="text-[10px] text-bone/65">{c.sumDifferences}</p>
              <p
                className={cx(
                  "num mt-1.5 text-[22px] leading-none tabular-nums",
                  recon.summary.differences > 0 ? "text-[#e0a08c]" : "text-bone"
                )}
              >
                {recon.summary.differences}
              </p>
              <p className="num mt-2 text-[11px] text-bone/75 tabular-nums">
                {c.sumDifferenceTotal}: {egp(recon.summary.differenceTotal)}
              </p>
            </div>
            <div
              className={cx(
                "rounded-[3px] border p-4",
                recon.summary.notFound > 0
                  ? "border-[#e0a08c]/40 bg-[#e0a08c]/[0.05]"
                  : "border-bone/12"
              )}
            >
              <p className="text-[10px] text-bone/65">{c.sumNotFound}</p>
              <p
                className={cx(
                  "num mt-1.5 text-[22px] leading-none tabular-nums",
                  recon.summary.notFound > 0 ? "text-[#e0a08c]" : "text-bone"
                )}
              >
                {recon.summary.notFound}
              </p>
              <p className="num mt-2 text-[11px] text-bone/75 tabular-nums">
                {c.sumNotFoundTotal}: {egp(recon.summary.notFoundTotal)}
              </p>
            </div>
            <div className="rounded-[3px] border border-bone/12 p-4">
              <p className="text-[10px] text-bone/65">{c.sumStatementTotal}</p>
              <p className="num mt-1.5 text-[22px] leading-none text-bone tabular-nums">
                {egp(recon.summary.statementTotal)}
              </p>
              <p className="mt-2 text-[10.5px] text-bone/60">
                {c.sumMatched}: {recon.summary.matched} · {c.sumAlready}:{" "}
                {recon.summary.alreadyCollected}
              </p>
            </div>
          </div>

          {recon.lines.length === 0 ? (
            <p className="mt-5 text-[12px] text-bone/60">{c.noLines}</p>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => selectCollectable(recon)}
                  className={smallBtn}
                >
                  {c.selectAll}
                </button>
                <span className="text-[10.5px] text-bone/60">
                  {selectedIds.length} · {egp(selectedTotal)}
                </span>
              </div>

              <div className="mt-3 overflow-x-auto rounded-[3px] border border-bone/12">
                <table className="w-full min-w-[760px] border-collapse text-start text-[11px]">
                  <thead>
                    <tr className="border-b border-bone/12 bg-ink/60 text-[9px] tracking-[0.12em] text-bone/60 uppercase">
                      <th className="px-3 py-2.5 text-start font-normal">{c.colSelect}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colOrder}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colCustomer}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colAmount}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colExpected}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colDiff}</th>
                      <th className="px-3 py-2.5 text-start font-normal">{c.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recon.lines.map((line) => {
                      const oid = line.orderId ?? "";
                      const checked = Boolean(oid && oid in selected);
                      return (
                        <tr
                          key={`${line.line}-${line.identifier}`}
                          className="border-b border-bone/8 last:border-0"
                        >
                          <td className="px-3 py-2.5 align-top">
                            {line.collectable && oid && line.amount !== null ? (
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(oid, line.amount!)}
                                aria-label={`${c.colSelect} ${oid}`}
                                className="mt-0.5 h-3.5 w-3.5 accent-[#c9ad8b]"
                              />
                            ) : (
                              <span className="text-bone/35">—</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            {line.orderId ? (
                              <Link
                                href={`/admin/orders/${line.orderId}`}
                                className="num text-sand underline-offset-4 hover:underline"
                                dir="ltr"
                              >
                                {line.orderId}
                              </Link>
                            ) : (
                              <span className="num text-bone/75" dir="ltr">
                                {line.identifier || "—"}
                              </span>
                            )}
                            {line.orderId &&
                              line.identifier &&
                              line.identifier.toUpperCase() !== line.orderId.toUpperCase() && (
                                <span className="mt-0.5 block text-[10px] text-bone/55" dir="ltr">
                                  {line.identifier}
                                </span>
                              )}
                          </td>
                          <td className="px-3 py-2.5 align-top text-bone/75">
                            {line.customer ?? "—"}
                          </td>
                          <td className="num px-3 py-2.5 align-top text-bone tabular-nums">
                            {line.amount !== null ? egp(line.amount) : "—"}
                          </td>
                          <td className="num px-3 py-2.5 align-top text-bone/75 tabular-nums">
                            {line.expected !== undefined ? egp(line.expected) : "—"}
                          </td>
                          <td
                            className={cx(
                              "num px-3 py-2.5 align-top tabular-nums",
                              line.difference && Math.abs(line.difference) > 0.01
                                ? "text-[#e0a08c]"
                                : "text-bone/55"
                            )}
                          >
                            {line.difference !== undefined
                              ? `${line.difference > 0 ? "+" : ""}${egp(line.difference)}`
                              : "—"}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <span
                              className={cx(
                                "inline-block rounded-full border px-2.5 py-1 text-[9.5px] whitespace-nowrap",
                                statusClass[line.status]
                              )}
                            >
                              {statusLabel[line.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="mt-5 rounded-[3px] border border-bone/12 bg-ink/50 p-4">
                {!confirming ? (
                  <button
                    type="button"
                    disabled={selectedIds.length === 0 || applying}
                    onClick={() => setConfirming(true)}
                    className={primaryBtn}
                  >
                    {selectedIds.length > 0 && currentAccount
                      ? c.applyBtn(
                          selectedIds.length,
                          egp(selectedTotal),
                          currentAccount.name
                        )
                      : c.applyBtnNone}
                  </button>
                ) : (
                  <div>
                    <p className="text-[12px] leading-relaxed text-bone/85">
                      {c.confirmTitle(
                        selectedIds.length,
                        egp(selectedTotal),
                        currentAccount?.name ?? "—"
                      )}
                    </p>
                    <p className="mt-1.5 text-[10.5px] leading-relaxed text-bone/60">
                      {c.confirmHint}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={applying}
                        onClick={() => void apply()}
                        className={primaryBtn}
                      >
                        {applying ? c.applying : c.confirmYes}
                      </button>
                      <button
                        type="button"
                        disabled={applying}
                        onClick={() => setConfirming(false)}
                        className={smallBtn}
                      >
                        {c.confirmNo}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      <section className="mt-6 rounded-[3px] border border-bone/12 bg-[#0b0b0e] p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="display text-[17px]">{c.outstandingTitle}</h2>
            <p className="mt-1.5 max-w-2xl text-[11.5px] leading-relaxed text-bone/65">
              {c.outstandingHint}
            </p>
          </div>
          <button type="button" onClick={() => void loadMeta()} className={smallBtn}>
            {c.refresh}
          </button>
        </div>

        {outstandingList.length === 0 ? (
          <p className="mt-4 text-[12px] text-sand">{c.outstandingEmpty}</p>
        ) : (
          <>
            <p className="mt-4 text-[11px] text-bone/65">
              {outstandingList.length} · {c.outstandingTotal}:{" "}
              <span className="num text-sand tabular-nums">{egp(outstandingSum)}</span>
            </p>
            <ul className="mt-3 grid gap-2 md:grid-cols-2">
              {outstandingList.map((o) => (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[3px] border border-bone/10 bg-ink/50 px-3.5 py-2.5 text-[11px]"
                >
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="num text-sand underline-offset-4 hover:underline"
                    dir="ltr"
                  >
                    {o.id}
                  </Link>
                  <span className="text-bone/75">{o.customer}</span>
                  <span className="num text-bone/60" dir="ltr">
                    {o.phone}
                  </span>
                  <span className="ms-auto flex items-center gap-3">
                    <span className="text-[10px] text-bone/60">
                      {c.colWaiting}: {c.daysWaiting(o.daysWaiting)}
                    </span>
                    <span className="num text-bone tabular-nums">{egp(o.total)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
