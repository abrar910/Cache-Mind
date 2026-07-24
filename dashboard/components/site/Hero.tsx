"use client";

import { motion, useReducedMotion } from "framer-motion";
import { AuroraBackground } from "./AuroraBackground";
import { MagneticButton } from "./MagneticButton";
import { DecisionBrain } from "./DecisionBrain";
import { HeroMetrics } from "./HeroMetrics";

const ease = [0.22, 1, 0.36, 1] as const;

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease } },
};

const HEADLINE = ["One decision", "before every", "GPU call."];

export function Hero() {
  const reduce = useReducedMotion();

  return (
    <section className="relative flex min-h-screen w-full items-center overflow-hidden">
      <AuroraBackground />

      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-16 px-6 pb-28 pt-32 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-10">
        {/* ---------------- left: copy ---------------- */}
        <motion.div variants={container} initial="hidden" animate="show">
          {/* eyebrow */}
          <motion.div variants={fadeUp} className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.04] px-4 py-1.5 text-[13px] text-[#c6d0e0] backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
            </span>
            The Intelligence Layer Behind Every AI Request.
          </motion.div>

          {/* headline — per-line mask reveal */}
          <h1 className="text-[clamp(2.35rem,5.6vw,5rem)] font-semibold leading-[0.98] tracking-[-0.03em]" style={{ fontFamily: "var(--font-display)" }}>
            {HEADLINE.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <motion.span
                  className={`block whitespace-nowrap ${i === 0 ? "text-gradient" : "text-white"}`}
                  initial={reduce ? undefined : { y: "110%" }}
                  animate={reduce ? undefined : { y: 0 }}
                  transition={{ duration: 0.9, ease, delay: 0.25 + i * 0.12 }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          {/* subtitle — one intentional line */}
          <motion.p variants={fadeUp} className="mt-7 max-w-md text-[17px] leading-relaxed text-[#9aa7bd]">
            Every request is analyzed, routed, cached, and optimized before it reaches expensive GPU infrastructure.
          </motion.p>

          {/* buttons */}
          <motion.div variants={fadeUp} className="mt-9 flex flex-wrap items-center gap-4">
            <MagneticButton variant="primary" onClick={() => (window.location.href = "/")}>
              <PlayIcon /> Watch Live Demo
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => document.getElementById("architecture")?.scrollIntoView({ behavior: "smooth" })}>
              View Architecture <ArrowIcon />
            </MagneticButton>
          </motion.div>

          {/* live metrics */}
          <motion.div variants={fadeUp} className="mt-12">
            <HeroMetrics />
          </motion.div>
        </motion.div>

        {/* ---------------- right: the decision brain ---------------- */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease, delay: 0.35 }}
          className="relative"
        >
          <DecisionBrain />
        </motion.div>
      </div>

      {/* scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2"
      >
        <div className="flex flex-col items-center gap-2 text-[#6b7891]">
          <span className="text-[11px] uppercase tracking-[0.3em]">Scroll</span>
          <div className="flex h-9 w-5 justify-center rounded-full border border-white/15 pt-1.5">
            <span className="scroll-dot h-1.5 w-1.5 rounded-full bg-cyan-300" />
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function PlayIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
  );
}
function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-300 group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  );
}
