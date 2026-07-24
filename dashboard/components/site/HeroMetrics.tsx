"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** Count-up on mount. Driven by setInterval (not rAF) so it advances even when
 * the tab isn't compositing — avoids the "number sticks at 0" trap. */
function useCountUp(target: number, duration = 1500, reduce = false) {
  const [v, setV] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setV(target);
      return;
    }
    const t0 = Date.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      setV(target * ease(p));
      if (p >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [target, duration, reduce]);
  return v;
}

export function HeroMetrics() {
  const reduce = !!useReducedMotion();

  const cost = useCountUp(48210, 1700, reduce);
  const hit = useCountUp(86.4, 1500, reduce);
  const acc = useCountUp(94.2, 1600, reduce);

  // decision latency — settles, then breathes with a tiny random walk
  const [lat, setLat] = useState(0.82);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setLat((l) => Math.max(0.6, Math.min(1.1, l + (Math.random() - 0.5) * 0.16))), 1400);
    return () => clearInterval(t);
  }, [reduce]);

  // cost keeps ticking up after the count-up, so it reads "live"
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setExtra((e) => e + Math.floor(Math.random() * 40) + 10), 1600);
    return () => clearInterval(t);
  }, [reduce]);

  const items = [
    { value: `$${Math.round(cost + extra).toLocaleString()}`, label: "GPU cost saved" },
    { value: `${hit.toFixed(1)}%`, label: "cache hit ratio" },
    { value: `${acc.toFixed(1)}%`, label: "routing accuracy" },
    { value: `${lat.toFixed(2)} ms`, label: "decision latency" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      {items.map((it, i) => (
        <div key={it.label} className="flex items-center gap-8">
          <div>
            <div className="text-[clamp(1.35rem,2vw,1.7rem)] font-semibold tabular-nums leading-none text-white" style={{ fontFamily: "var(--font-display)" }}>
              {it.value}
            </div>
            <div className="mt-1.5 text-[12.5px] text-[#8a97ad]">{it.label}</div>
          </div>
          {i < items.length - 1 && <div className="hidden h-9 w-px bg-white/10 sm:block" />}
        </div>
      ))}
    </div>
  );
}
