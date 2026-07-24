"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/** Cinematic "traditional gateway vs a decision layer" diagram.
 * Lane A (prominent): every request funnels into one hot, overloaded GPU while
 * cost / latency / queue climb. Lane B (teaser): a glowing decision node quietly
 * peels most requests away before a cool GPU — the "how" is saved for later. */
export function ProblemViz() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });

  const [cost, setCost] = useState(0);
  const [lat, setLat] = useState(38);
  const [q, setQ] = useState(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const id = setInterval(() => {
      setCost((c) => c + Math.floor(Math.random() * 28) + 16);
      setLat((l) => Math.min(880, l + Math.floor(Math.random() * 36) + 14));
      setQ((x) => Math.min(24, x + (Math.random() > 0.35 ? 1 : 0)));
    }, 620);
    return () => clearInterval(id);
  }, [inView, reduce]);

  const filled = Math.min(8, Math.ceil(q / 3));

  return (
    <div
      ref={ref}
      className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.02] p-5 backdrop-blur-xl"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      {/* heat glow from the overloaded GPU */}
      <div className="pointer-events-none absolute -right-10 top-6 h-56 w-56 rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(circle, rgba(245,158,11,0.16), transparent 70%)" }} />

      {/* header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
          <span className="text-[11px] font-medium tracking-[0.16em] text-[#c6d0e0]" style={{ fontFamily: "var(--font-display)" }}>
            TRADITIONAL GATEWAY
          </span>
        </div>
        <span className="text-[10px] tracking-[0.14em] text-[#6b7891]">NO COORDINATION</span>
      </div>

      {/* flow diagram */}
      <svg viewBox="0 0 420 290" className="mt-4 w-full" style={{ overflow: "visible" }}>
        <defs>
          <radialGradient id="gpuHot" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#fcd34d" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>
        </defs>

        {/* ── Lane A · everything reaches the GPU ── */}
        <text x="10" y="52" fontSize="9.5" letterSpacing="1" fill="#fbbf24" opacity="0.85" style={{ fontFamily: "var(--font-display)" }}>REQUESTS</text>
        <line x1="24" y1="96" x2="330" y2="96" stroke="rgba(251,191,36,0.18)" strokeWidth="1.2" />
        {/* gateway pass-through */}
        <rect x="150" y="82" width="9" height="28" rx="3" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.18)" />
        <text x="154" y="74" textAnchor="middle" fontSize="8.5" fill="#8a97ad" style={{ fontFamily: "var(--font-display)" }}>gateway</text>

        {/* growing queue */}
        {Array.from({ length: 8 }).map((_, i) => (
          <motion.rect
            key={i}
            x={250 + i * 9} y={86} width={6} height={20} rx={1.5}
            fill={i < filled ? "#f59e0b" : "rgba(255,255,255,0.06)"}
            animate={{ opacity: i < filled ? 1 : 0.5 }}
          />
        ))}
        <text x="286" y="126" textAnchor="middle" fontSize="8" fill="#6b7891" style={{ fontFamily: "var(--font-display)" }}>queue</text>

        {/* hot GPU */}
        <motion.g animate={reduce ? undefined : { opacity: [0.9, 1, 0.9] }} transition={{ duration: 1.8, repeat: Infinity }}>
          <rect x="346" y="72" width="56" height="48" rx="11" fill="url(#gpuHot)" opacity="0.9" />
          <rect x="346" y="72" width="56" height="48" rx="11" fill="none" stroke="#fbbf24" strokeWidth="1" />
          <text x="374" y="92" textAnchor="middle" fontSize="12" fill="#1a1204" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>GPU</text>
          <text x="374" y="106" textAnchor="middle" fontSize="9" fill="#3a2708" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>$$$ · hot</text>
        </motion.g>

        {/* lane A request particles — all reach the GPU */}
        {!reduce && [0, 0.6, 1.2, 1.8].map((d, i) => (
          <circle key={i} r="2.6" fill="#fbbf24">
            <animateMotion path="M24,96 L346,96" dur="2.4s" begin={`${d}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="0;1;1;0.2" dur="2.4s" begin={`${d}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* ── Lane B · a decision layer (teaser) ── */}
        <text x="10" y="196" fontSize="9.5" letterSpacing="1" fill="#22d3ee" opacity="0.5" style={{ fontFamily: "var(--font-display)" }}>REQUESTS</text>
        <line x1="24" y1="228" x2="330" y2="228" stroke="rgba(34,211,238,0.12)" strokeWidth="1.2" />

        {/* decision node — glowing, internals hidden */}
        <circle cx="155" cy="228" r="26" fill="rgba(34,211,238,0.10)" />
        {!reduce && (
          <motion.circle cx="155" cy="228" r="18" fill="none" stroke="rgba(167,139,250,0.4)" strokeWidth="1" strokeDasharray="2 6"
            style={{ transformOrigin: "155px 228px" }} animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }} />
        )}
        <circle cx="155" cy="228" r="11" fill="rgba(10,16,22,0.9)" stroke="rgba(34,211,238,0.6)" strokeWidth="1.2" />
        <motion.circle cx="155" cy="228" r="3.5" fill="#22d3ee"
          animate={reduce ? undefined : { opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.6, repeat: Infinity }} />
        <text x="155" y="266" textAnchor="middle" fontSize="8.5" fill="#22d3ee" opacity="0.55" style={{ fontFamily: "var(--font-display)" }}>one decision earlier</text>

        {/* cool GPU — mostly idle */}
        <rect x="346" y="204" width="56" height="48" rx="11" fill="rgba(34,211,238,0.06)" stroke="rgba(34,211,238,0.28)" strokeWidth="1" />
        <text x="374" y="224" textAnchor="middle" fontSize="12" fill="#cfeffb" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>GPU</text>
        <text x="374" y="238" textAnchor="middle" fontSize="8.5" fill="#5b8aa0" style={{ fontFamily: "var(--font-display)" }}>cool</text>

        {/* lane B particles — most peel away, few continue */}
        {!reduce && (
          <>
            {[0, 0.9, 1.8].map((d, i) => (
              <circle key={`peel-${i}`} r="2.4" fill="#22d3ee">
                <animateMotion path="M24,228 L138,228 Q175,225 210,150" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.9;0.9;0" dur="2.2s" begin={`${d}s`} repeatCount="indefinite" />
              </circle>
            ))}
            <circle r="2.4" fill="#7dd3fc">
              <animateMotion path="M170,228 L346,228" dur="2.6s" begin="1.3s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;0.9;0.9;0.2" dur="2.6s" begin="1.3s" repeatCount="indefinite" />
            </circle>
          </>
        )}
      </svg>

      {/* climbing consequences */}
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4">
        <Consequence label="cost" value={`$${cost.toLocaleString()}`} />
        <Consequence label="p95 latency" value={`${lat} ms`} />
        <Consequence label="queue depth" value={`${q}`} />
      </div>
    </div>
  );
}

function Consequence({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="flex items-center gap-1 text-[clamp(1.1rem,1.7vw,1.4rem)] font-semibold tabular-nums leading-none text-amber-400" style={{ fontFamily: "var(--font-display)" }}>
        {value}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
      </span>
      <span className="mt-1.5 text-[11.5px] tracking-wide text-[#8a97ad]">{label}</span>
    </div>
  );
}
