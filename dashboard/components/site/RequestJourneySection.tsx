"use client";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { JourneyPipeline } from "./JourneyPipeline";

export function RequestJourneySection() {
  return (
    <section id="request-journey" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      {/* soft atmosphere in the hero's language */}
      <div className="pointer-events-none absolute right-1/2 top-16 -z-10 h-80 w-[640px] translate-x-1/2 rounded-full opacity-45 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.11), rgba(167,139,250,0.07) 55%, transparent 75%)" }} />

      <SectionHeading
        align="center"
        eyebrow="THE REQUEST JOURNEY"
        title={
          <>
            Every request{" "}
            <br className="hidden sm:block" />
            <span className="text-gradient">earns its GPU.</span>
          </>
        }
        lede="Before a prompt is allowed to spend GPU time, CacheMind runs it through nine coordinated checks. Most requests are answered long before a GPU is ever touched."
      />

      <Reveal delay={0.1} y={34} className="mt-16 lg:mt-20">
        <JourneyPipeline />
      </Reveal>
    </section>
  );
}
