"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useRef } from "react";

/** Magnetic button — subtly pulls toward the cursor, with a light-sweep on hover. */
export function MagneticButton({
  children,
  variant = "primary",
  onClick,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  onClick?: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 18 });
  const sy = useSpring(y, { stiffness: 250, damping: 18 });

  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  const base =
    "group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full px-7 py-3.5 text-[15px] font-medium tracking-tight transition-colors";

  if (variant === "primary") {
    return (
      <motion.button
        ref={ref}
        onMouseMove={onMove}
        onMouseLeave={reset}
        onClick={onClick}
        style={{ x: sx, y: sy }}
        whileTap={{ scale: 0.97 }}
        className={`${base} text-[#04121a]`}
      >
        <span className="absolute inset-0 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400" />
        <span className="absolute inset-0 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-70 bg-gradient-to-r from-cyan-300 to-violet-400" />
        <span className="pointer-events-none absolute -inset-y-8 -left-1/2 w-1/2 rotate-12 bg-white/40 blur-md transition-transform duration-700 group-hover:translate-x-[320%]" />
        <span className="relative z-10 flex items-center gap-2.5 font-semibold">{children}</span>
      </motion.button>
    );
  }

  return (
    <motion.button
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={reset}
      onClick={onClick}
      style={{ x: sx, y: sy }}
      whileTap={{ scale: 0.97 }}
      className={`${base} border border-white/15 bg-white/[0.04] text-[#e9eef8] backdrop-blur-md hover:border-white/30 hover:bg-white/[0.07]`}
    >
      <span className="pointer-events-none absolute inset-0 rounded-full opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ boxShadow: "0 0 30px rgba(34,211,238,0.15) inset" }} />
      <span className="relative z-10 flex items-center gap-2.5">{children}</span>
    </motion.button>
  );
}
