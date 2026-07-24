"use client";

import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";
import { InfraBlueprint } from "./InfraBlueprint";

export function BlueprintSection() {
  return (
    <section id="blueprint" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <SectionHeading
        align="center"
        eyebrow="LIVE INFRASTRUCTURE BLUEPRINT"
        title={<>How CacheMind runs <br className="hidden sm:block" /><span className="text-gradient">in production.</span></>}
        lede="CacheMind drops into an existing AI inference platform as one gateway layer — coordinating every request through a shared-state decision engine before it ever reaches a GPU."
      />

      <Reveal delay={0.1} y={30} className="mt-14 lg:mt-16">
        <InfraBlueprint />
      </Reveal>
    </section>
  );
}
