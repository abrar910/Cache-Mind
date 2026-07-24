"use client";

import { useEffect, useRef } from "react";

/** Cursor-following radial spotlight. Listens on window (the host layer is
 * pointer-events:none, so it can't receive events itself) and writes --mx/--my
 * as CSS vars via rAF — no React re-render per move. Only lights up while the
 * cursor is within the host section's bounds. */
export function MouseSpotlight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let mx = 50;
    let my = 30;
    const host = el.parentElement?.parentElement ?? el.parentElement; // the hero <section>

    const apply = () => {
      el.style.setProperty("--mx", `${mx}%`);
      el.style.setProperty("--my", `${my}%`);
      raf = 0;
    };

    const onMove = (e: MouseEvent) => {
      if (!host) return;
      const r = host.getBoundingClientRect();
      const inside =
        e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        el.classList.remove("is-live");
        return;
      }
      mx = ((e.clientX - r.left) / r.width) * 100;
      my = ((e.clientY - r.top) / r.height) * 100;
      el.classList.add("is-live");
      if (!raf) raf = requestAnimationFrame(apply);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return <div ref={ref} className="spotlight" />;
}
