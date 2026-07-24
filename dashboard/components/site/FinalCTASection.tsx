"use client";

import { motion } from "framer-motion";
import { Reveal } from "./Reveal";
import { MagneticButton } from "./MagneticButton";
import { Particles } from "./Particles";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const BADGES = [
  { t: "GPU Cost", d: "↓", c: "#34d399" },
  { t: "Latency", d: "↓", c: "#34d399" },
  { t: "Cache Hit", d: "↑", c: "#22d3ee" },
  { t: "Smart Routing", d: "✓", c: "#a78bfa" },
  { t: "Infrastructure Ready", d: "", c: "#22d3ee" },
];

export function FinalCTASection() {
  return (
    <section id="get-started" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <div className="relative overflow-hidden rounded-[36px] border border-white/10 px-6 py-20 text-center sm:px-12 lg:py-28">
        {/* premium gradient + blueprint + particles */}
        <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(160deg, rgba(34,211,238,0.10), rgba(167,139,250,0.07) 45%, rgba(5,6,10,0) 80%)" }} />
        <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(120,160,220,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(120,160,220,0.05) 1px, transparent 1px)", backgroundSize: "40px 40px", maskImage: "radial-gradient(120% 90% at 50% 0%, #000 30%, transparent 85%)" }} />
        <div className="pointer-events-none absolute inset-0 opacity-60"><Particles count={38} /></div>
        <div className="pointer-events-none absolute left-1/2 top-0 h-[340px] w-[620px] -translate-x-1/2 rounded-full opacity-60 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.18), rgba(167,139,250,0.12) 55%, transparent 75%)" }} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        <div className="relative">
          <Reveal>
            <h2 className="mx-auto max-w-3xl text-[clamp(2.1rem,4.6vw,3.7rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white" style={{ fontFamily: "var(--font-display)" }}>
              Decide before<br /><span className="text-gradient">you compute.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-[#9aa7bd]">
              CacheMind puts one intelligent decision in front of every request — lower GPU cost, higher efficiency, better performance, and infrastructure that scales without scaling spend.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <MagneticButton variant="primary" onClick={() => (window.location.href = "/")}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg> Watch Live Demo
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => (window.location.href = "/mission-control")}>Open Mission Control</MagneticButton>
              <MagneticButton variant="secondary" onClick={() => (window.location.href = "/performance")}>Performance Lab</MagneticButton>
            </div>
          </Reveal>

          <Reveal delay={0.26}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-2.5">
              {BADGES.map((b, i) => (
                <motion.span
                  key={b.t}
                  animate={{ y: [0, -4, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, delay: i * 0.35, ease: "easeInOut" }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[12.5px] text-[#c6d0e0] backdrop-blur-md"
                  style={{ fontFamily: MONO }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: b.c, boxShadow: `0 0 8px ${b.c}` }} />
                  {b.t} {b.d && <span style={{ color: b.c }}>{b.d}</span>}
                </motion.span>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
