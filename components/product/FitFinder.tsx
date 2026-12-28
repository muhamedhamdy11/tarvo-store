"use client";

import { useEffect, useMemo, useState } from "react";
import { cx, localizedNumber } from "@/lib/format";
import { useLang } from "@/lib/i18n";

export type FitKind = "tops" | "bottoms";
type FitPref = "close" | "regular" | "relaxed";

const STORE_KEY = "tarvo_fit_v1";
const CANON = ["XS", "S", "M", "L", "XL", "XXL"];

/** Rough weight bands per size. Height, shape and fit preference shift them
 *  by a size; the centimetre chart stays the source of truth. */
const BANDS: Record<FitKind, Array<[string, number, number]>> = {
  tops: [
    ["S", 45, 65],
    ["M", 65, 75],
    ["L", 75, 85],
    ["XL", 85, 95],
    ["XXL", 95, 130],
  ],
  bottoms: [
    ["S", 45, 62],
    ["M", 62, 72],
    ["L", 72, 82],
    ["XL", 82, 92],
    ["XXL", 92, 130],
  ],
};

type Saved = {
  h?: number;
  w?: number;
  shapes?: Partial<Record<FitKind, [number, number]>>;
  fit?: FitPref;
  sizes?: Partial<Record<FitKind, string>>;
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const rank = (size: string) => {
  const i = CANON.indexOf(size.toUpperCase());
  return i < 0 ? 1 : i;
};

function readSaved(): Saved {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : {};
  } catch {
    return {};
  }
}

export function FitFinder({
  kind,
  rows,
  availableSizes,
  onPick,
  onResult,
}: {
  kind: FitKind;
  rows: Array<Record<string, string>>;
  /** Sizes that can actually be bought right now (in stock for the colour). */
  availableSizes?: string[];
  /** When given, the result offers a button that selects the size. */
  onPick?: (size: string) => void;
  onResult?: (size: string | null) => void;
}) {
  const { t, lang } = useLang();
  const [step, setStep] = useState(1);
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(70);
  const [shapes, setShapes] = useState<Record<FitKind, [number, number]>>({
    tops: [1, 1],
    bottoms: [1, 1],
  });
  const [fit, setFit] = useState<FitPref>("regular");
  const [result, setResult] = useState<string | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [savedSize, setSavedSize] = useState<string | null>(null);

  const order = useMemo(() => {
    const fromRows = rows.map((r) => r.size).filter(Boolean);
    if (fromRows.length) return fromRows;
    if (availableSizes?.length) return availableSizes;
    return CANON.slice(1);
  }, [rows, availableSizes]);

  useEffect(() => {
    const s = readSaved();
    if (s.h) setHeight(s.h);
    if (s.w) setWeight(s.w);
    if (s.shapes) {
      setShapes({
        tops: s.shapes.tops ?? [1, 1],
        bottoms: s.shapes.bottoms ?? [1, 1],
      });
    }
    if (s.fit) setFit(s.fit);
    setSavedSize(s.sizes?.[kind] ?? null);
  }, [kind]);

  const setShape = (which: 0 | 1, value: number) =>
    setShapes((prev) => ({
      ...prev,
      [kind]: which === 0 ? [value, prev[kind][1]] : [prev[kind][0], value],
    }));

  const calculate = () => {
    const h = clamp(height, 120, 220);
    const w = clamp(weight, 35, 160);
    const bands = BANDS[kind];
    let band = bands.findIndex(([, lo, hi]) => w >= lo && w < hi);
    if (band < 0) band = w < bands[0][1] ? 0 : bands.length - 1;
    let idx = rank(bands[band][0]);
    let hard = 0;
    if (h >= 190) hard += 1;
    else if (h <= 162) hard -= 1;
    const shapeScore = shapes[kind][0] + shapes[kind][1];
    let soft = 0;
    if (shapeScore >= 3) soft += 1;
    else if (shapeScore <= 1) soft -= 1;
    if (fit === "close") soft -= 1;
    else if (fit === "relaxed") soft += 1;
    // Shape and fit are subjective: together they move at most one size.
    idx = clamp(idx + hard + clamp(soft, -1, 1), 1, CANON.length - 1);

    const wanted = CANON[idx];
    const pool = availableSizes?.length ? availableSizes : order;
    let picked = pool.find((s) => rank(s) === idx);
    if (!picked) {
      picked = [...pool].sort(
        (a, b) => Math.abs(rank(a) - idx) - Math.abs(rank(b) - idx)
      )[0];
    }
    if (!picked) picked = wanted;

    setSwapped(picked !== wanted);
    setResult(picked);
    setSavedSize(picked);
    setStep(4);
    onResult?.(picked);

    try {
      const prev = readSaved();
      const next: Saved = {
        ...prev,
        h,
        w,
        fit,
        shapes: { ...prev.shapes, [kind]: shapes[kind] },
        sizes: { ...prev.sizes, [kind]: picked },
      };
      localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const reset = () => {
    setStep(1);
    setResult(null);
    setSwapped(false);
    onResult?.(null);
  };

  const stepLabel = (n: number) => (n === 1 ? t("fit.step1") : n === 2 ? t("fit.step2") : t("fit.step3"));
  const n = (value: number) => localizedNumber(value, lang);

  const fitOptions: Array<{ key: FitPref; title: string; sub: string }> = [
    { key: "close", title: t("fit.fitClose"), sub: t("fit.fitCloseSub") },
    { key: "regular", title: t("fit.fitRegular"), sub: t("fit.fitRegularSub") },
    { key: "relaxed", title: t("fit.fitRelaxed"), sub: t("fit.fitRelaxedSub") },
  ];
  const fitLabel = fitOptions.find((o) => o.key === fit)?.title ?? "";

  const shapeRows: Array<{ label: string; value: number; set: (v: number) => void; opts: [string, string, string] }> =
    kind === "tops"
      ? [
          { label: t("size.chest"), value: shapes.tops[0], set: (v) => setShape(0, v), opts: [t("fit.narrow"), t("fit.average"), t("fit.wide")] },
          { label: t("fit.stomach"), value: shapes.tops[1], set: (v) => setShape(1, v), opts: [t("fit.flat"), t("fit.average"), t("fit.round")] },
        ]
      : [
          { label: t("size.waist"), value: shapes.bottoms[0], set: (v) => setShape(0, v), opts: [t("fit.narrow"), t("fit.average"), t("fit.wide")] },
          { label: t("size.hip"), value: shapes.bottoms[1], set: (v) => setShape(1, v), opts: [t("fit.narrow"), t("fit.average"), t("fit.wide")] },
        ];

  return (
    <div className="rounded-[3px] border border-bone/12 bg-bone/[0.03] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="eyebrow mb-1">TARVO — {lang === "ar" ? "المقاسات" : "Fit"}</p>
          <h4 className="display text-[22px] leading-tight">{t("fit.title")}</h4>
        </div>
        {savedSize && (
          <span className="rounded-full border border-sand/40 px-2.5 py-1 text-[9.5px] text-sand">
            {t("fit.saved")}: <span className="num">{savedSize}</span>
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-bone/60">{t("fit.copy")}</p>

      <ol className="mt-4 flex items-center gap-2">
        {[1, 2, 3].map((i) => (
          <li key={i} className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className={cx(
                "grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[9px]",
                step > i
                  ? "border-sand bg-sand text-ink"
                  : step === i
                    ? "border-sand text-sand"
                    : "border-bone/20 text-bone/40"
              )}
              aria-hidden
            >
              {step > i ? "✓" : n(i)}
            </span>
            <span className={cx("truncate text-[9.5px]", step === i ? "text-bone" : "text-bone/45")}>
              {stepLabel(i)}
            </span>
            {i < 3 && <span className={cx("h-px flex-1", step > i ? "bg-sand/60" : "bg-bone/15")} aria-hidden />}
          </li>
        ))}
      </ol>

      <div key={step} className="toast-in mt-5">
        {step === 1 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {[
              { label: t("fit.height"), unit: lang === "ar" ? "سم" : "cm", value: height, set: setHeight, min: 120, max: 220 },
              { label: t("fit.weight"), unit: lang === "ar" ? "كجم" : "kg", value: weight, set: setWeight, min: 35, max: 160 },
            ].map((m) => (
              <div key={m.label}>
                <span className="field-label !mb-0">
                  {m.label} <span className="text-bone/40">({m.unit})</span>
                </span>
                <div className="mt-2 flex items-center gap-3" dir="ltr">
                  <button
                    type="button"
                    onClick={() => m.set(clamp(m.value - 1, m.min, m.max))}
                    aria-label="-"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-bone/60 hover:text-bone"
                  >
                    −
                  </button>
                  <span className="num min-w-[4.5ch] text-center text-[32px] leading-none tabular-nums">
                    {n(m.value)}
                  </span>
                  <button
                    type="button"
                    onClick={() => m.set(clamp(m.value + 1, m.min, m.max))}
                    aria-label="+"
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-bone/20 text-bone/60 transition hover:border-bone/60 hover:text-bone"
                  >
                    +
                  </button>
                </div>
                <input
                  type="range"
                  min={m.min}
                  max={m.max}
                  value={m.value}
                  aria-label={m.label}
                  onChange={(e) => m.set(Number(e.target.value))}
                  dir="ltr"
                  className="mt-3 w-full accent-sand"
                />
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            {shapeRows.map((row) => (
              <div key={row.label}>
                <p className="field-label">{row.label}</p>
                <div role="group" aria-label={row.label} className="grid grid-cols-3 gap-2">
                  {row.opts.map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={row.value === i}
                      onClick={() => row.set(i)}
                      className={cx(
                        "flex flex-col items-center gap-2 rounded-[3px] border px-2 py-3 text-[11px] transition",
                        row.value === i
                          ? "border-bone bg-bone text-ink"
                          : "border-bone/20 text-bone/60 hover:border-bone/50 hover:text-bone"
                      )}
                    >
                      <span className="flex items-end gap-[3px]" aria-hidden>
                        {[0, 1, 2].map((b) => (
                          <span
                            key={b}
                            className={cx("w-[3px] rounded-full bg-current", b <= i ? "opacity-90" : "opacity-20")}
                            style={{ height: `${6 + b * 3}px` }}
                          />
                        ))}
                      </span>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-2">
            {fitOptions.map((o) => (
              <button
                key={o.key}
                type="button"
                aria-pressed={fit === o.key}
                onClick={() => setFit(o.key)}
                className={cx(
                  "flex items-center justify-between gap-4 rounded-[3px] border px-4 py-3 text-start transition",
                  fit === o.key
                    ? "border-bone bg-bone text-ink"
                    : "border-bone/20 text-bone/70 hover:border-bone/50 hover:text-bone"
                )}
              >
                <span>
                  <span className="block text-[12.5px]">{o.title}</span>
                  <span className={cx("mt-0.5 block text-[10.5px]", fit === o.key ? "text-ink/60" : "text-bone/50")}>
                    {o.sub}
                  </span>
                </span>
                <span
                  className={cx(
                    "h-3.5 w-3.5 shrink-0 rounded-full border",
                    fit === o.key ? "border-sand-deep bg-sand-deep" : "border-bone/30"
                  )}
                  aria-hidden
                />
              </button>
            ))}
          </div>
        )}

        {step === 4 && result && (
          <div className="rounded-[3px] border border-sand/40 bg-sand/[0.08] p-4">
            <p className="eyebrow !text-sand">{t("fit.result")}</p>
            <p className="display mt-1 text-[54px] leading-none text-sand">{result}</p>
            <p className="mt-3 text-[11.5px] leading-relaxed text-bone/70">
              {lang === "ar"
                ? `التقدير من ${n(height)} سم و${n(weight)} كجم، شكل جسمك، وقصة «${fitLabel}».`
                : `Estimated from ${height} cm and ${weight} kg, your shape and the “${fitLabel}” fit.`}
            </p>
            {swapped && <p className="mt-2 text-[11px] text-sand">{t("fit.swapped")}</p>}
            <p className="mt-2 text-[10.5px] leading-relaxed text-bone/55">{t("fit.resultNote")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {onPick && (
                <button
                  type="button"
                  onClick={() => onPick(result)}
                  className="btn btn-bone !px-5 !py-2.5"
                >
                  <span>
                    {t("fit.pick")} {result}
                  </span>
                </button>
              )}
              <button type="button" onClick={reset} className="btn btn-outline !px-5 !py-2.5">
                <span>{t("fit.again")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {step < 4 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="text-[10.5px] text-bone/55 underline decoration-bone/25 underline-offset-4 transition hover:text-bone"
            >
              {t("fit.back")}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => (step === 3 ? calculate() : setStep((s) => s + 1))}
            className="btn btn-bone !px-6 !py-2.5"
          >
            <span>{step === 3 ? t("fit.calc") : t("fit.next")}</span>
          </button>
        </div>
      )}
    </div>
  );
}
