"use client";

import { useState } from "react";
import { cx } from "@/lib/format";
import {
  MediaError,
  uploadImage,
  type MediaErrorCode,
} from "@/lib/media/client";

const C = {
  ar: {
    upload: "ارفع صورة",
    change: "غيّر الصورة",
    remove: "شيل",
    compressing: "بنضغط الصورة…",
    uploading: "بنرفع…",
    drop: "سيب الصورة هنا",
    placeholder: "أو الصق مسار / رابط الصورة",
    hint: "JPG أو PNG — بنضغطها تلقائيًا وأقصى عرض 1600px",
    uploaded: "تم الرفع ✓",
    errors: {
      not_image: "الملف ده مش صورة.",
      too_large: "الصورة كبيرة جدًا — الحد 25 ميجا قبل الضغط.",
      decode: "مش قادرين نقرا الصورة دي — حوّلها JPG وجرّب تاني.",
      unauthorized: "الجلسة انتهت — سجّل الدخول تاني.",
      bad_type: "الصيغة دي مش مدعومة — استخدم JPG أو PNG أو WebP.",
      storage: "التخزين مش متاح دلوقتي — جرّب تاني بعد شوية.",
      network: "النت قطع — جرّب تاني.",
      server: "الرفع فشل — جرّب تاني.",
    } as Record<MediaErrorCode, string>,
  },
  en: {
    upload: "Upload image",
    change: "Replace image",
    remove: "Remove",
    compressing: "Compressing…",
    uploading: "Uploading…",
    drop: "Drop the image here",
    placeholder: "Or paste an image path / URL",
    hint: "JPG or PNG — auto-compressed, max 1600px wide",
    uploaded: "Uploaded ✓",
    errors: {
      not_image: "That file is not an image.",
      too_large: "Image is too large — limit is 25 MB before compression.",
      decode: "Could not read that image — convert it to JPG and retry.",
      unauthorized: "Session expired — sign in again.",
      bad_type: "Unsupported format — use JPG, PNG or WebP.",
      storage: "Storage is unavailable right now — try again shortly.",
      network: "Connection dropped — try again.",
      server: "Upload failed — try again.",
    } as Record<MediaErrorCode, string>,
  },
} as const;

type Lang = keyof typeof C;

export function MediaField({
  lang,
  label,
  value,
  onChange,
  folder = "products",
  compact = false,
  hint,
  className,
}: {
  lang: Lang;
  label: string;
  value?: string;
  onChange: (url: string) => void;
  folder?: string;
  compact?: boolean;
  hint?: string;
  className?: string;
}) {
  const c = C[lang];
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"compress" | "upload">("compress");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  const accept = async (file: File | undefined) => {
    if (!file || busy) return;
    setError("");
    setMessage("");
    setBusy(true);
    setStage("compress");
    try {
      const result = await uploadImage(file, folder, setStage);
      onChange(result.url);
      setMessage(`${c.uploaded} · ${Math.max(1, Math.round(result.bytes / 1024))} KB`);
    } catch (err) {
      const code = err instanceof MediaError ? err.code : "server";
      setError(c.errors[code] ?? c.errors.server);
    } finally {
      setBusy(false);
      setStage("compress");
    }
  };

  const previewSize = compact ? "h-20 w-16" : "h-36 w-28";

  return (
    <div className={cx("min-w-0", className ?? (compact ? "w-full sm:w-[260px]" : "w-full"))}>
      <span className="field-label">{label}</span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void accept(e.dataTransfer.files?.[0]);
        }}
        className={cx(
          "flex items-start gap-3 rounded-[3px] border bg-[#0b0b0e] p-3 transition",
          dragging ? "border-sand/70 bg-sand/[0.04]" : "border-bone/12"
        )}
      >
        <div
          className={cx(
            "relative shrink-0 overflow-hidden rounded-[2px] border border-bone/15 bg-ink",
            previewSize
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <span
              aria-hidden
              className="grid h-full w-full place-items-center text-[18px] text-bone/20"
            >
              +
            </span>
          )}
          {(busy || dragging) && (
            <span className="absolute inset-0 grid place-items-center bg-ink/80 px-1 text-center text-[8.5px] leading-tight text-bone">
              {busy ? (stage === "compress" ? c.compressing : c.uploading) : c.drop}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label
              className={cx(
                "inline-flex cursor-pointer items-center rounded-full border border-bone/25 px-3.5 py-2 text-[9.5px] tracking-[0.12em] uppercase transition hover:border-bone hover:text-bone",
                busy ? "pointer-events-none opacity-40" : "text-bone/75"
              )}
            >
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  void accept(file);
                }}
              />
              {value ? c.change : c.upload}
            </label>
            {value && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setMessage("");
                  onChange("");
                }}
                className="rounded-full border border-bone/20 px-3.5 py-2 text-[9.5px] tracking-[0.12em] text-bone/60 uppercase transition hover:border-[#b4543e]/70 hover:text-[#e0a08c] disabled:opacity-30"
              >
                {c.remove}
              </button>
            )}
          </div>

          <input
            className={cx("field text-[11px]", compact && "!py-2")}
            dir="ltr"
            value={value ?? ""}
            placeholder={c.placeholder}
            onChange={(e) => {
              setError("");
              setMessage("");
              onChange(e.target.value);
            }}
            aria-label={c.placeholder}
          />
          <p
            className={cx(
              "text-[10px] leading-relaxed",
              error ? "text-[#e0a08c]" : message ? "text-sand" : "text-bone/55"
            )}
            role={error ? "alert" : undefined}
          >
            {error || message || (hint ? `${hint} — ${c.hint}` : c.hint)}
          </p>
        </div>
      </div>
    </div>
  );
}
