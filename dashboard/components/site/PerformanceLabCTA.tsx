"use client";

import { motion } from "framer-motion";
import { Reveal } from "./Reveal";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const STATS = [
  { v: "−86%", l: "GPU cost" },
  { v: "−67%", l: "latency" },
  { v: "74%", l: "cache hit" },
  { v: "0", l: "GPUs to try it" },
];

export function PerformanceLabCTA() {
  return (
    <section id="performance-lab" className="relative z-10 mx-auto max-w-7xl px-6 py-14 lg:px-10 lg:py-20">
      <Reveal y={30}>
        <motion.a
          href="/performance"
          whileHover={{ y: -4 }}
          transition={{ type: "spring", stiffness: 200, damping: 22 }}
          className="group relative block overflow-hidden rounded-[32px] border border-white/10 bg-[#080c14]/80 p-8 backdrop-blur-xl sm:p-12 lg:p-14"
        >
          {/* blueprint grid + glow */}
          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(90,140,200,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(90,140,200,0.05) 1px, transparent 1px)", backgroundSize: "30px 30px", maskImage: "radial-gradient(120% 90% at 100% 0%, #000 30%, transparent 80%)" }} />
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full opacity-60 blur-[120px]" style={{ background: "radial-gradient(circle, rgba(56,189,248,0.18), rgba(167,139,250,0.1) 55%, transparent 75%)" }} />
          <span className="pointer-events-none absolute -inset-y-16 -left-1/3 w-1/3 -rotate-12 bg-white/[0.05] blur-2xl transition-transform duration-1000 group-hover:translate-x-[420%]" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            {/* left · copy */}
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 text-[12px] tracking-[0.14em] text-cyan-300" style={{ fontFamily: MONO }}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" /> PERFORMANCE LAB
              </div>

              <h2 className="text-[clamp(2rem,4vw,3.2rem)] font-semibold leading-[1.03] tracking-[-0.03em] text-white" style={{ fontFamily: "var(--font-display)" }}>
                Don&apos;t take our word for it.<br />
                <span className="text-gradient">Benchmark it yourself.</span>
              </h2>

              <p className="mt-5 max-w-lg text-[16.5px] leading-relaxed text-[#9aa7bd]">
                Simulate any workload and watch CacheMind cut GPU calls, cost and latency in real time — reproducible, interactive, and yours to break.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <span className="relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-cyan-300 via-cyan-400 to-blue-500 px-7 py-3.5 text-[15px] font-semibold text-[#04121a]">
                  Open Performance Lab
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-300 group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </span>
                <span className="text-[13px] text-[#5f7085]" style={{ fontFamily: MONO }}>no GPUs required · runs in your browser</span>
              </div>

              <div className="mt-9 flex flex-wrap gap-x-8 gap-y-4">
                {STATS.map((s) => (
                  <div key={s.l}>
                    <div className="text-[22px] font-semibold tabular-nums text-white" style={{ fontFamily: MONO }}>{s.v}</div>
                    <div className="mt-0.5 text-[12px] text-[#7c8ea6]" style={{ fontFamily: MONO }}>{s.l}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* right · decorative benchmark chart (traditional vs cachemind) */}
            <div className="relative hidden rounded-2xl border border-white/8 bg-white/[0.015] p-5 lg:block">
              <div className="mb-3 flex items-center justify-between text-[11px]" style={{ fontFamily: MONO }}>
                <span className="text-[#8fa2ba]">GPU COST · WITHOUT vs WITH</span>
                <span className="text-emerald-300">−86%</span>
              </div>
              <svg viewBox="0 0 320 150" className="w-full">
                {[40, 80, 120].map((y) => <line key={y} x1="0" y1={y} x2="320" y2={y} stroke="rgba(255,255,255,0.05)" />)}
                {/* traditional (orange, high) */}
                <path d="M0 40 L60 44 L120 38 L180 46 L240 40 L320 44 L320 150 L0 150 Z" fill="rgba(251,146,60,0.08)" />
                <path d="M0 40 L60 44 L120 38 L180 46 L240 40 L320 44" fill="none" stroke="#fb923c" strokeWidth="2" strokeLinecap="round" />
                {/* cachemind (blue, dropping) */}
                <motion.path d="M0 60 L60 78 L120 96 L180 112 L240 124 L320 132" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round"
                  initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: "easeInOut" }} />
                <motion.circle cx="320" cy="132" r="4" fill="#38bdf8" initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true }} transition={{ delay: 1.5 }} />
              </svg>
              <div className="mt-3 flex gap-4 text-[11px]" style={{ fontFamily: MONO }}>
                <span style={{ color: "#fb923c" }}>■ Traditional</span><span style={{ color: "#38bdf8" }}>■ CacheMind</span>
              </div>
            </div>
          </div>
        </motion.a>
      </Reveal>
    </section>
  );
}
