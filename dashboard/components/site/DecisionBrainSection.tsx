"use client";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { BrainMap } from "./BrainMap";

const SIGNALS = [
  "cache similarity",
  "request difficulty",
  "GPU utilization",
  "queue depth",
  "GPU health",
  "historical traffic",
  "session affinity",
];

export function DecisionBrainSection() {
  return (
    <section id="decision-brain" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      {/* soft aurora + grid so it stays in the hero's design language */}
      <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-80 w-[680px] -translate-x-1/2 rounded-full opacity-50 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(167,139,250,0.12), rgba(34,211,238,0.08) 55%, transparent 75%)" }} />

      <SectionHeading
        align="center"
        eyebrow="THE DECISION BRAIN"
        title={
          <>
            The whole cluster,{" "}
            <br className="hidden sm:block" />
            <span className="text-gradient">thinking as one.</span>
          </>
        }
        lede="Before a request reaches a GPU, it enters the Decision Brain. Six subsystems reason over one shared cluster state, then commit to a single coordinated decision — not a pipeline of steps, one mind."
      />

      <Reveal delay={0.1} y={34} className="mt-16 lg:mt-20">
        <BrainMap />
      </Reveal>

      <Reveal delay={0.15}>
        <div className="mx-auto mt-14 max-w-3xl text-center">
          <div className="mb-4 text-[12px] tracking-[0.2em] text-[#6b7891]">EVERY DECISION WEIGHS</div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {SIGNALS.map((s) => (
              <span key={s} className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[13px] text-[#c6d0e0]">
                {s}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
