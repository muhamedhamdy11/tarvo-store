"use client";

import { useEffect, useState } from "react";
import { Mark } from "./Logo";

export function Preloader() {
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

    document.body.style.overflow = "hidden";
    let value = 0;
    const tick = window.setInterval(() => {
      value = Math.min(100, value + Math.random() * 13 + 5);
      setPct(Math.round(value));
      if (value >= 100) {
        window.clearInterval(tick);
        window.setTimeout(() => {
          setPhase("exit");
          window.setTimeout(() => {
            try {
              sessionStorage.setItem("tarvo_seen", "1");
            } catch {
              /* ignore */
            }
            document.body.style.overflow = "";
            setPhase("done");
          }, 720);
        }, 320);
      }
    }, 110);

    return () => {
      window.clearInterval(tick);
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
          <span className="font-brand text-[11px] text-bone/60">CAIRO</span>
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
          <p className="mt-3 text-[9px] tracking-[0.32em] text-bone/40 uppercase">
            Wear your everyday
          </p>
        </div>

        <div className="mt-14">
          <div className="pl-bar">
            <span style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
          <div className="mt-4 flex items-center justify-between text-[10px] tracking-[0.2em] text-bone/45 uppercase">
            <span>Loading the drop</span>
            <span className="num tabular-nums text-bone/80">
              {String(pct).padStart(3, "0")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
