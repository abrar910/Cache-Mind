"use client";

// Performance Lab primitives (premium theme). Count-up + segmented option control.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MONO, P } from "./theme";

/** setInterval-based tween (robust in preview panes where rAF can stall). */
export function useCountUp(value: number, ms = 750): number {
  const [display, setDisplay] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = Date.now();
    const a = from.current;
    const id = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      setDisplay(a + (value - a) * e);
      if (t >= 1) { clearInterval(id); from.current = value; }
    }, 24);
    return () => { clearInterval(id); from.current = value; };
  }, [value, ms]);
  return display;
}

export function CountUp({ value, decimals = 0, prefix = "", suffix = "", ms = 750 }: {
  value: number; decimals?: number; prefix?: string; suffix?: string; ms?: number;
}) {
  const d = useCountUp(value, ms);
  return <>{prefix}{d.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</>;
}

export function Segmented<T extends string | number>({ label, options, value, onChange, render }: {
  label: string; options: T[]; value: T; onChange: (v: T) => void; render?: (v: T) => ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.12em]" style={{ color: P.faint, fontFamily: MONO }}>{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = o === value;
          return (
            <button key={String(o)} onClick={() => onChange(o)}
              className="relative rounded-lg border px-3.5 py-1.5 text-[12px] font-medium transition-all"
              style={{
                fontFamily: MONO,
                color: on ? "#04121a" : P.muted,
                background: on ? "linear-gradient(100deg,#67e8f9,#22d3ee,#a78bfa)" : "rgba(255,255,255,0.03)",
                borderColor: on ? "transparent" : P.border,
                boxShadow: on ? "0 0 22px rgba(34,211,238,0.28)" : "none",
                fontWeight: on ? 700 : 500,
              }}>
              {render ? render(o) : String(o)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
