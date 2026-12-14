"use client";

/**
 * Last-resort boundary: replaces the root layout when the layout itself
 * fails, so it cannot use providers, hooks or global styles. Self-contained
 * inline styles only. Arabic-first (the site default) with English below.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#08080a",
          color: "#efe9de",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <div>
          <p
            style={{
              fontSize: "11px",
              letterSpacing: "0.32em",
              color: "#c9ad8b",
              margin: 0,
            }}
          >
            500 — TARVO
          </p>
          <h1 style={{ fontSize: "28px", margin: "18px 0 10px", lineHeight: 1.4 }}>
            حصلت مشكلة مؤقتة
          </h1>
          <p style={{ fontSize: "14px", opacity: 0.75, margin: "0 auto 8px", maxWidth: "420px", lineHeight: 1.9 }}>
            حصلت مشكلة مؤقتة من عندنا — جرّب تاني بعد لحظة، ولو فضلت موجودة كلّمنا واتساب.
          </p>
          <p style={{ fontSize: "12px", opacity: 0.5, margin: "0 auto 28px", maxWidth: "420px", lineHeight: 1.8 }}>
            Something went wrong on our side — please retry in a moment, or message us on WhatsApp.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                background: "#c9ad8b",
                color: "#08080a",
                border: "none",
                borderRadius: "999px",
                padding: "12px 26px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              جرّب تاني
            </button>
            <a
              href="/"
              style={{
                background: "transparent",
                color: "#efe9de",
                border: "1px solid rgba(239,233,222,0.35)",
                borderRadius: "999px",
                padding: "12px 26px",
                fontSize: "13px",
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              الرئيسية
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
