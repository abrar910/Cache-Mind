"use client";

import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { useState } from "react";

/** Minimal floating nav — transparent over the hero, condenses into a glass
 * pill once the user scrolls. Wordmark + one live CTA, no dead links. */
export function SiteNav() {
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setSolid(y > 24));

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4"
    >
      <div
        className={`flex w-full max-w-7xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-500 sm:px-5 ${
          solid ? "border border-white/10 bg-[#080b12]/70 backdrop-blur-xl" : "border border-transparent"
        }`}
      >
        {/* wordmark */}
        <a href="/site" className="group flex items-center gap-2.5">
          <span className="relative grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-cyan-400/25 to-violet-400/20 ring-1 ring-white/10">
            <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee] transition-transform duration-500 group-hover:scale-125" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>
            CacheMind
          </span>
        </a>

        {/* center links */}
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
          {[
            { label: "Capabilities", href: "#core-intelligence" },
            { label: "Mission Control", href: "/mission-control" },
            { label: "Performance Lab", href: "/performance" },
          ].map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="text-[14px] text-[#9aa7bd] transition-colors duration-200 hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* right */}
        <div className="flex items-center gap-1.5">
          <span className="mr-2 hidden items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-[12px] text-[#8a97ad] sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            gateway online
          </span>
          <a
            href="/"
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-white px-4 py-2 text-[13.5px] font-semibold text-[#04121a] transition-transform active:scale-[0.97]"
          >
            <span className="pointer-events-none absolute -inset-y-6 -left-1/2 w-1/2 rotate-12 bg-cyan-200/50 blur-md transition-transform duration-700 group-hover:translate-x-[320%]" />
            <span className="relative z-10">Live Demo</span>
          </a>
        </div>
      </div>
    </motion.header>
  );
}
