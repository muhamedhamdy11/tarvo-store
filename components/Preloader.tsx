"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { Mark } from "./Logo";

export function Preloader() {
  const { lang } = useLang();
  const [phase, setPhase] = useState<"loading" | "exit" | "done">("loading");
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("tarvo_seen") === "1";
    } catch {
      seen = false;
    }
    if (seen) {
      setPhase("done");
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }

    document.body.style.overflow = "hidden";
    const start = performance.now();
    let finished = false;
    let value = 0;
    let tick = 0;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearInterval(tick);
      setPct(100);
      setPhase("exit");
      window.setTimeout(() => {
        try {
          sessionStorage.setItem("tarvo_seen", "1");
        } catch {
          /* ignore */
        }
        document.body.style.overflow = "";
        setPhase("done");
      }, 420);
    };
    tick = window.setInterval(() => {
      value = Math.min(100, value + Math.random() * 20 + 10);
      setPct(Math.round(value));
    }, 60);
    // Exit once the real page assets are ready (min display 550ms, hard cap
    // 1.3s) so the intro never becomes the bottleneck for first paint.
    const onLoad = () => {
      const wait = Math.max(0, 550 - (performance.now() - start));
      window.setTimeout(finish, wait);
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    const cap = window.setTimeout(finish, 1300);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(cap);
      window.removeEventListener("load", onLoad);
      document.body.style.overflow = "";
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`pl ${phase === "exit" ? "pl-out" : ""}`}
      aria-hidden="true"
    >
      <div className="pl-inner">
        <div className="mb-10 flex items-center justify-between">
          <span className="eyebrow !text-[9px]">TARVO — DROP 001</span>
          <span className="font-brand text-[11px] text-bone/60">EGYPT</span>
        </div>

        <div className="flex flex-col items-center">
          <Mark
            className="pl-mark h-20 w-20 text-sand"
            strokeWidth={1.6}
            hole={false}
          />
          <div className="pl-word mt-7 overflow-hidden">
            <span className="font-brand block text-[clamp(2.4rem,7vw,4.6rem)] text-bone">
              TARVO
            </span>
          </div>
          <p className="mt-3 text-[9px] tracking-[0.32em] text-bone/65 uppercase">
            {lang === "ar" ? "البس كل يوم" : "Wear your everyday"}
          </p>
        </div>

        <div className="mt-14">
          <div className="pl-bar">
            <span style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
          <div className="mt-4 flex items-center justify-between text-[10px] tracking-[0.2em] text-bone/70 uppercase">
            <span>Drop 001</span>
            <span className="num tabular-nums text-bone/80">{pct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
