"use client";

import { Reveal } from "./Reveal";
import { MagneticButton } from "./MagneticButton";
import { MissionControlPreview } from "./MissionControlPreview";

const FEATURES = ["Live request decisions", "Semantic cache intelligence", "GPU cluster health", "Predictive operations"];

export function MissionControlSection() {
  return (
    <section id="mission-control" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <div className="pointer-events-none absolute right-1/2 top-16 -z-10 h-80 w-[640px] translate-x-1/2 rounded-full opacity-40 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.1), rgba(167,139,250,0.06) 55%, transparent 75%)" }} />

      <div className="grid items-center gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        {/* left · copy */}
        <div>
          <Reveal>
            <div className="mb-5 flex items-center gap-2.5">
              <span className="h-px w-6 bg-cyan-400/60" />
              <span className="text-[12px] font-medium tracking-[0.22em] text-cyan-300/90" style={{ fontFamily: "var(--font-display)" }}>MISSION CONTROL</span>
            </div>
          </Reveal>
          <Reveal delay={0.06}>
            <h2 className="text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.025em] text-white" style={{ fontFamily: "var(--font-display)" }}>
              See every decision,<br /><span className="text-gradient">every GPU, every ms.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.12}>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-[#9aa7bd]">
              Full operational visibility across CacheMind&apos;s decision engine, semantic cache, GPU infrastructure and predictive operations — live.
            </p>
          </Reveal>
          <Reveal delay={0.18}>
            <ul className="mt-8 grid max-w-md grid-cols-2 gap-x-6 gap-y-3.5">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-3 text-[14.5px] text-[#c6d0e0]">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-cyan-400/30 bg-cyan-400/10">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#67e8f9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <MagneticButton variant="primary" onClick={() => (window.location.href = "/mission-control")}>
                Launch Mission Control
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </MagneticButton>
              <MagneticButton variant="secondary" onClick={() => document.getElementById("blueprint")?.scrollIntoView({ behavior: "smooth" })}>
                Explore Infrastructure
              </MagneticButton>
            </div>
          </Reveal>
        </div>

        {/* right · preview */}
        <Reveal delay={0.1} y={34}>
          <MissionControlPreview />
        </Reveal>
      </div>
    </section>
  );
}
