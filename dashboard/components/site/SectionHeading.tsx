"use client";

import { Reveal } from "./Reveal";
import type { ReactNode } from "react";

/** Swiss-precision section heading: small tracked eyebrow, oversized display
 * title, optional muted lede. Left- or center-aligned. */
export function SectionHeading({
  eyebrow,
  title,
  lede,
  align = "left",
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  align?: "left" | "center";
  className?: string;
}) {
  const center = align === "center";
  return (
    <div className={`${center ? "mx-auto max-w-3xl text-center" : "max-w-2xl"} ${className}`}>
      <Reveal>
        <div className={`mb-5 flex items-center gap-2.5 ${center ? "justify-center" : ""}`}>
          <span className="h-px w-6 bg-cyan-400/60" />
          <span className="text-[12px] font-medium tracking-[0.22em] text-cyan-300/90" style={{ fontFamily: "var(--font-display)" }}>
            {eyebrow}
          </span>
        </div>
      </Reveal>
      <Reveal delay={0.06}>
        <h2
          className="text-[clamp(1.9rem,3.6vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.025em] text-white"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {title}
        </h2>
      </Reveal>
      {lede && (
        <Reveal delay={0.12}>
          <p className={`mt-5 text-[17px] leading-relaxed text-[#9aa7bd] ${center ? "mx-auto max-w-2xl" : "max-w-xl"}`}>
            {lede}
          </p>
        </Reveal>
      )}
    </div>
  );
}
