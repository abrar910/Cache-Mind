"use client";

import { Particles } from "./Particles";
import { MouseSpotlight } from "./MouseSpotlight";

/** Seven-layer cinematic depth stack. Every layer is pointer-events-none
 * so it never blocks interaction — except MouseSpotlight, which listens on
 * the parent section. Order = far → near. */
export function AuroraBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* 1. base canvas comes from .site-root bg */}
      {/* 2. aurora gradient */}
      <div className="aurora" />
      <div className="aurora-3" />
      {/* 3. engineering grid (coarse + fine) */}
      <div className="grid-floor" />
      <div className="grid-fine" />
      {/* 4. floating particles */}
      <Particles />
      {/* 5. atmospheric floor glow */}
      <div className="floor-glow" />
      {/* 6. grain */}
      <div className="noise" />
      {/* 7. mouse spotlight (self-manages pointer-events on parent) */}
      <MouseSpotlight />
      {/* vignette to seat the content */}
      <div className="vignette" />
    </div>
  );
}
