"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState, type ReactNode } from "react";

/* design space — container keeps this exact aspect so SVG (px) and the DOM
 * overlay (%) stay pixel-aligned under uniform scaling. */
const W = 920;
const H = 680;
const CX = 460;
const CY = 285;
const CORE_R = 60;

type Module = {
  key: string;
  label: string;
  sub: string;
  desc: string;
  x: number;
  y: number;
  icon: ReactNode;
};

// clockwise from the top
const MODULES: Module[] = [
  { key: "exact", label: "Exact Cache", sub: "byte-exact", x: 460, y: 75, icon: <IconExact />, desc: "Returns byte-identical repeats instantly — before a single model runs." },
  { key: "semantic", label: "Semantic Cache", sub: "MiniLM + FAISS", x: 711, y: 180, icon: <IconSemantic />, desc: "Checks semantic similarity with MiniLM embeddings and FAISS before spending GPU resources." },
  { key: "router", label: "Cost-Aware Router", sub: "difficulty → tier", x: 711, y: 390, icon: <IconRouter />, desc: "Chooses the lowest-cost GPU tier capable of answering accurately." },
  { key: "scaling", label: "Predictive Scaling", sub: "demand forecast", x: 460, y: 495, icon: <IconScaling />, desc: "Forecasts demand and pre-warms capacity before the spike arrives." },
  { key: "failure", label: "Failure Predictor", sub: "GPU health", x: 209, y: 390, icon: <IconFailure />, desc: "Predicts GPU failures before requests are ever assigned." },
  { key: "scheduler", label: "Smart Scheduler", sub: "healthiest pod", x: 209, y: 180, icon: <IconScheduler />, desc: "Places each request on the healthiest, least-congested pod." },
];

const BAR = { x: 150, y: 596, w: 620, h: 62 };

function coreEdge(x: number, y: number) {
  const dx = CX - x;
  const dy = CY - y;
  const d = Math.hypot(dx, dy) || 1;
  const r = CORE_R + 8;
  return { x: CX - (dx / d) * r, y: CY - (dy / d) * r };
}
const pct = (v: number, total: number) => `${(v / total) * 100}%`;

export function BrainMap() {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="relative mx-auto w-full max-w-[960px]" style={{ perspective: 1400 }}>
      {/* ambient glow */}
      <div className="pointer-events-none absolute inset-0 -z-10 blur-3xl" style={{ background: "radial-gradient(circle at 50% 42%, rgba(34,211,238,0.16), transparent 58%)" }} />

      <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" style={{ overflow: "visible" }}>
          <defs>
            <radialGradient id="bm-core" cx="50%" cy="40%" r="62%">
              <stop offset="0%" stopColor="#eefcff" />
              <stop offset="38%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#6d3bf5" />
            </radialGradient>
            <radialGradient id="bm-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(34,211,238,0.5)" />
              <stop offset="100%" stopColor="rgba(34,211,238,0)" />
            </radialGradient>
          </defs>

          {/* ── faint module → shared-state drop lines ── */}
          {MODULES.map((m) => {
            const tx = Math.max(BAR.x + 30, Math.min(BAR.x + BAR.w - 30, m.x));
            return (
              <g key={`ss-${m.key}`}>
                <line x1={m.x} y1={m.y} x2={tx} y2={BAR.y} stroke="rgba(120,160,220,0.10)" strokeWidth="1" />
                {!reduce && (
                  <circle r="1.6" fill="#7dd3fc" opacity="0.5">
                    <animateMotion path={`M${m.x},${m.y} L${tx},${BAR.y}`} dur="3.4s" repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}

          {/* ── shared cluster state bar ── */}
          <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx="16" fill="rgba(255,255,255,0.03)" stroke="rgba(34,211,238,0.22)" strokeWidth="1" />
          <rect x={BAR.x} y={BAR.y} width={BAR.w} height="1.5" fill="rgba(34,211,238,0.4)" />
          <text x={CX} y={BAR.y + 26} textAnchor="middle" fontSize="13" letterSpacing="2.5" fill="#cfeffb" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>SHARED CLUSTER STATE</text>
          <text x={CX} y={BAR.y + 45} textAnchor="middle" fontSize="10.5" letterSpacing="1" fill="#6b8aa0" style={{ fontFamily: "var(--font-display)" }}>every module reads · writes · one source of truth</text>
          {!reduce && Array.from({ length: 9 }).map((_, i) => (
            <circle key={i} cx={BAR.x + 40 + i * ((BAR.w - 80) / 8)} cy={BAR.y + BAR.h - 8} r="1.6" fill="#22d3ee" opacity="0.5">
              <animate attributeName="opacity" values="0.15;0.7;0.15" dur="2.4s" begin={`${i * 0.18}s`} repeatCount="indefinite" />
            </circle>
          ))}

          {/* ── core ↔ shared state channel ── */}
          <line x1={CX} y1={CY + CORE_R} x2={CX} y2={BAR.y} stroke="rgba(34,211,238,0.22)" strokeWidth="1.4" />
          {!reduce && (
            <>
              <circle r="2.4" fill="#22d3ee">
                <animateMotion path={`M${CX},${CY + CORE_R} L${CX},${BAR.y}`} dur="2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;0" dur="2s" repeatCount="indefinite" />
              </circle>
              <circle r="2.4" fill="#a78bfa">
                <animateMotion path={`M${CX},${BAR.y} L${CX},${CY + CORE_R}`} dur="2s" begin="1s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;0" dur="2s" begin="1s" repeatCount="indefinite" />
              </circle>
            </>
          )}

          {/* ── module → core links + inflow particles ── */}
          {MODULES.map((m, i) => {
            const e = coreEdge(m.x, m.y);
            const on = hover === i;
            return (
              <g key={`link-${m.key}`}>
                <line x1={m.x} y1={m.y} x2={e.x} y2={e.y} stroke={on ? "rgba(34,211,238,0.7)" : "rgba(125,175,235,0.22)"} strokeWidth={on ? 2 : 1.2} />
                {!reduce && (
                  <circle r={on ? "3" : "2.2"} fill={on ? "#8be9ff" : "#7dd3fc"}>
                    <animateMotion path={`M${m.x},${m.y} L${e.x},${e.y}`} dur={on ? "1s" : "2s"} begin={`${i * 0.3}s`} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;1;1;0" dur={on ? "1s" : "2s"} begin={`${i * 0.3}s`} repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}

          {/* ── the decision brain core ── */}
          <circle cx={CX} cy={CY} r="102" fill="url(#bm-glow)" opacity="0.7" />
          {!reduce && (
            <>
              <motion.circle cx={CX} cy={CY} r="80" fill="none" stroke="rgba(167,139,250,0.3)" strokeWidth="1" strokeDasharray="2 9"
                style={{ transformOrigin: `${CX}px ${CY}px` }} animate={{ rotate: 360 }} transition={{ duration: 26, repeat: Infinity, ease: "linear" }} />
              <motion.circle cx={CX} cy={CY} r={CORE_R} fill="none" stroke="rgba(34,211,238,0.5)" strokeWidth="1.5"
                initial={{ opacity: 0.6, scale: 1 }} animate={{ opacity: 0, scale: 1.5 }} transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
                style={{ transformOrigin: `${CX}px ${CY}px` }} />
            </>
          )}
          <motion.circle
            cx={CX} cy={CY} r={CORE_R} fill="url(#bm-core)"
            animate={reduce ? undefined : { scale: [1, 1.045, 1] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          />
          <circle cx={CX} cy={CY} r={CORE_R} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <text x={CX} y={CY - 4} textAnchor="middle" fontSize="14" fill="#04121a" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>CacheMind</text>
          <text x={CX} y={CY + 13} textAnchor="middle" fontSize="9.5" letterSpacing="1.6" fill="rgba(4,18,26,0.78)" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>DECISION BRAIN</text>
        </svg>

        {/* ── DOM module overlay (hover targets) ── */}
        <div className="absolute inset-0">
          {MODULES.map((m, i) => (
            <div
              key={m.key}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct(m.x, W), top: pct(m.y, H) }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover((h) => (h === i ? null : h))}
            >
              <motion.div
                animate={reduce ? undefined : { y: [0, i % 2 ? 5 : -5, 0] }}
                transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut" }}
                className={`group flex cursor-default items-center gap-3 rounded-2xl border px-3.5 py-2.5 backdrop-blur-xl transition-colors duration-300 ${
                  hover === i ? "border-cyan-400/60 bg-cyan-400/[0.08]" : "border-white/10 bg-white/[0.03] hover:border-white/20"
                }`}
                style={{ boxShadow: hover === i ? "0 0 34px rgba(34,211,238,0.25)" : "0 8px 26px rgba(0,0,0,0.35)" }}
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{ background: "linear-gradient(145deg, rgba(34,211,238,0.22), rgba(34,211,238,0.06))", color: "#22d3ee", boxShadow: "inset 0 0 0 1px rgba(34,211,238,0.28)" }}
                >
                  {m.icon}
                </span>
                <div className="min-w-0 whitespace-nowrap pr-1">
                  <div className="text-[13.5px] font-semibold leading-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{m.label}</div>
                  <div className="text-[11px] text-[#8a97ad]">{m.sub}</div>
                </div>
              </motion.div>
            </div>
          ))}

          {/* tooltip — sits inward, pointing toward the brain */}
          {hover !== null && (
            <motion.div
              key={MODULES[hover].key}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-none absolute z-20 w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-cyan-400/25 bg-[#080b12]/90 px-4 py-3 backdrop-blur-xl"
              style={{
                left: pct(MODULES[hover].x + (CX - MODULES[hover].x) * 0.34, W),
                top: pct(MODULES[hover].y + (CY - MODULES[hover].y) * 0.34, H),
                boxShadow: "0 12px 40px rgba(0,0,0,0.5)",
              }}
            >
              <div className="mb-1 text-[12.5px] font-semibold text-cyan-300" style={{ fontFamily: "var(--font-display)" }}>{MODULES[hover].label}</div>
              <div className="text-[12.5px] leading-relaxed text-[#c6d0e0]">{MODULES[hover].desc}</div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── icons ── */
function svg(children: ReactNode) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
  );
}
function IconExact() { return svg(<><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 12h8M12 8v8" /></>); }
function IconSemantic() { return svg(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>); }
function IconRouter() { return svg(<><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M6 8.5v3c0 1 .8 2 2 2h8c1.2 0 2-1 2-2v-3M12 13.5v2" /></>); }
function IconScaling() { return svg(<><path d="M3 17l5-6 4 3 6-8" /><path d="M18 6h3v3" /></>); }
function IconFailure() { return svg(<><path d="M12 3l9 16H3z" /><path d="M12 10v4M12 17h.01" /></>); }
function IconScheduler() { return svg(<><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 3v4M16 3v4M9 14l2 2 4-4" /></>); }
