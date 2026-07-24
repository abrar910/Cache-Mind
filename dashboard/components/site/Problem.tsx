"use client";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { ProblemViz } from "./ProblemViz";

const PAINS = ["Higher cost", "Higher latency", "GPU waste", "Cold starts", "Queue congestion", "Poor utilization"];

export function Problem() {
  return (
    <section id="problem" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      {/* soft atmospheric glow so it flows out of the hero */}
      <div className="pointer-events-none absolute left-0 top-24 -z-10 h-72 w-72 rounded-full opacity-50 blur-[120px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.10), transparent 70%)" }} />

      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
        {/* left · the story */}
        <div>
          <SectionHeading
            eyebrow="THE PROBLEM"
            title={
              <>
                AI infrastructure today{" "}
                <span className="text-white">reacts</span>
                <span className="text-[#5b6a80]"> — </span>
                <span className="text-gradient">it doesn&apos;t think.</span>
              </>
            }
            lede="Every request takes the same path — gateway to GPU — whether the answer already exists, a cheaper model would do, or the cluster is already overloaded. Each subsystem optimizes on its own. Nothing coordinates."
          />

          <Reveal delay={0.14}>
            <ul className="mt-10 grid max-w-md grid-cols-2 gap-x-6 gap-y-4">
              {PAINS.map((p) => (
                <li key={p} className="flex items-center gap-3 text-[14.5px] text-[#c6d0e0]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400/80 shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
                  {p}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* right · the animated comparison */}
        <Reveal y={34}>
          <div className="relative">
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[40px] opacity-60 blur-3xl" style={{ background: "radial-gradient(circle at 60% 40%, rgba(245,158,11,0.10), transparent 65%)" }} />
            <ProblemViz />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
