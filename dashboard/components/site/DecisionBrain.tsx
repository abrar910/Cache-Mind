"use client";

import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

/* ── geometry ───────────────────────────────────────────────────────────── */
const W = 480;
const H = 500;
const CX = 240;
const CY = 214;
const R_BRAIN = 46;

type Signal = { key: string; label: string; value: string };
const SIGNALS: Signal[] = [
  { key: "sim", label: "Similarity", value: "0.94" },
  { key: "diff", label: "Difficulty", value: "0.31" },
  { key: "queue", label: "GPU Queue", value: "12" },
  { key: "health", label: "GPU Health", value: "98%" },
  { key: "cost", label: "Est. Cost", value: "$0.004" },
  { key: "cluster", label: "Cluster", value: "OK" },
  { key: "session", label: "Session", value: "a1f" },
];

// spread signals across the upper arc (165° → 15°)
const R_SIGNAL = 172;
const signalPos = SIGNALS.map((s, i) => {
  const a = ((165 - i * (150 / (SIGNALS.length - 1))) * Math.PI) / 180;
  return { ...s, x: CX + R_SIGNAL * Math.cos(a), y: CY - R_SIGNAL * Math.sin(a) };
});

type Dest = { key: string; label: string; color: string; note: string; weight: number };
const DESTS: Dest[] = [
  { key: "cache", label: "Cache", color: "#34d399", note: "0 ms · $0", weight: 0.5 },
  { key: "eco", label: "Economy", color: "#22d3ee", note: "7B", weight: 0.26 },
  { key: "std", label: "Standard", color: "#a78bfa", note: "34B", weight: 0.16 },
  { key: "prem", label: "Premium", color: "#f59e0b", note: "120B", weight: 0.08 },
];
const DEST_Y = 466;
const destPos = DESTS.map((d, i) => ({ ...d, x: 66 + i * ((W - 132) / (DESTS.length - 1)), y: DEST_Y }));

function edgePoint(fromX: number, fromY: number, pad = 6) {
  const dx = CX - fromX;
  const dy = CY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  const r = R_BRAIN + pad;
  return { x: CX - (dx / d) * r, y: CY - (dy / d) * r };
}
function weightedPick() {
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < DESTS.length; i++) {
    acc += DESTS[i].weight;
    if (r <= acc) return i;
  }
  return 0;
}

/* ── component ──────────────────────────────────────────────────────────── */
export function DecisionBrain() {
  const reduce = useReducedMotion();
  const [decision, setDecision] = useState({ id: 0, dest: 0, latency: 0.8 });

  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setDecision((d) => ({ id: d.id + 1, dest: weightedPick(), latency: +(0.6 + Math.random() * 0.5).toFixed(2) }));
    }, 1750);
    return () => clearInterval(t);
  }, [reduce]);

  // mouse parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 110, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), { stiffness: 110, damping: 18 });
  const onMove = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => { mx.set(0); my.set(0); };

  const active = destPos[decision.dest];
  const activeEdge = useMemo(() => edgePoint(active.x, active.y, 2), [active.x, active.y]);

  return (
    <div className="relative mx-auto w-full max-w-[500px]" style={{ perspective: 1300 }} onMouseMove={reduce ? undefined : onMove} onMouseLeave={reset}>
      {/* volumetric halo */}
      <div className="pointer-events-none absolute inset-0 -z-10 blur-3xl" style={{ background: "radial-gradient(circle at 50% 42%, rgba(34,211,238,0.20), transparent 60%)" }} />

      {/* live decision readout */}
      <div className="pointer-events-none absolute right-1 top-1 z-20 flex items-center gap-2.5 rounded-full border border-white/10 bg-[#080b12]/70 px-3 py-1.5 backdrop-blur-xl">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: active.color, boxShadow: `0 0 8px ${active.color}` }} />
        <span className="text-[11px] tracking-wide text-[#8a97ad]">
          decision <span className="font-semibold text-white">{active.label}</span> · {decision.latency.toFixed(2)}ms
        </span>
      </div>

      <motion.div style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformStyle: "preserve-3d" }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ overflow: "visible" }}>
          <defs>
            <radialGradient id="brainCore" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#e6fbff" />
              <stop offset="35%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#6d3bf5" />
            </radialGradient>
            <radialGradient id="brainGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(34,211,238,0.55)" />
              <stop offset="100%" stopColor="rgba(34,211,238,0)" />
            </radialGradient>
            <filter id="soft"><feGaussianBlur stdDeviation="2.2" /></filter>
          </defs>

          {/* ── request entry (left) ── */}
          <g>
            <line x1="30" y1={CY} x2={CX - R_BRAIN - 6} y2={CY} stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 4" />
            {!reduce && (
              <circle r="2.5" fill="#cbd5e1">
                <animateMotion path={`M30,${CY} L${CX - R_BRAIN - 6},${CY}`} dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;1;1;0" dur="1.6s" repeatCount="indefinite" />
              </circle>
            )}
            <text x="30" y={CY - 12} textAnchor="middle" fontSize="9.5" letterSpacing="1.5" fill="#6b7891" style={{ fontFamily: "var(--font-display)" }}>REQUEST</text>
            <circle cx="30" cy={CY} r="3.5" fill="#94a3b8" />
          </g>

          {/* ── signal spokes + inflow particles ── */}
          {signalPos.map((s, i) => {
            const e = edgePoint(s.x, s.y);
            return (
              <g key={s.key}>
                <line x1={s.x} y1={s.y} x2={e.x} y2={e.y} stroke="rgba(120,160,220,0.16)" strokeWidth="1" />
                {!reduce && (
                  <circle r="1.8" fill="#7dd3fc">
                    <animateMotion path={`M${s.x},${s.y} L${e.x},${e.y}`} dur="1.9s" begin={`${i * 0.22}s`} repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0;0.9;0" dur="1.9s" begin={`${i * 0.22}s`} repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}

          {/* ── signal nodes ── */}
          {signalPos.map((s) => (
            <g key={`n-${s.key}`}>
              <circle cx={s.x} cy={s.y} r="3" fill="#0a1016" stroke="rgba(125,211,252,0.5)" strokeWidth="1.2" />
              <text x={s.x} y={s.y - 8} textAnchor="middle" fontSize="9.5" fill="#9aa7bd" style={{ fontFamily: "var(--font-display)" }}>{s.label}</text>
              <text x={s.x} y={s.y + 15} textAnchor="middle" fontSize="9" fill="#22d3ee" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>{s.value}</text>
            </g>
          ))}

          {/* ── decision output particle (brain → chosen destination) ── */}
          {!reduce && (
            <g key={decision.id}>
              <motion.circle
                r="6" fill={active.color} filter="url(#soft)"
                initial={{ cx: CX, cy: CY, opacity: 0 }}
                animate={{ cx: [CX, active.x], cy: [CY, DEST_Y - 16], opacity: [0, 0.8, 0] }}
                transition={{ duration: 0.72, ease: "easeIn" }}
              />
              <motion.circle
                r="3" fill="#ffffff"
                initial={{ cx: CX, cy: CY, opacity: 0 }}
                animate={{ cx: [CX, active.x], cy: [CY, DEST_Y - 16], opacity: [0, 1, 0.4, 0] }}
                transition={{ duration: 0.72, ease: "easeIn" }}
              />
            </g>
          )}

          {/* ── the brain ── */}
          <circle cx={CX} cy={CY} r="82" fill="url(#brainGlow)" opacity="0.7" />
          {/* rotating dashed processing ring */}
          {!reduce && (
            <motion.circle
              cx={CX} cy={CY} r="62" fill="none" stroke="rgba(167,139,250,0.35)" strokeWidth="1" strokeDasharray="2 8"
              style={{ transformOrigin: `${CX}px ${CY}px` }}
              animate={{ rotate: 360 }} transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
            />
          )}
          {/* decision flash ring */}
          {!reduce && (
            <motion.circle
              key={`flash-${decision.id}`} cx={CX} cy={CY} r={R_BRAIN} fill="none" stroke={active.color} strokeWidth="2"
              initial={{ opacity: 0.7, r: R_BRAIN }} animate={{ opacity: 0, r: R_BRAIN + 26 }} transition={{ duration: 0.9, ease: "easeOut" }}
            />
          )}
          {/* core */}
          <motion.circle
            cx={CX} cy={CY} r={R_BRAIN} fill="url(#brainCore)"
            animate={reduce ? undefined : { scale: [1, 1.045, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: `${CX}px ${CY}px` }}
          />
          <circle cx={CX} cy={CY} r={R_BRAIN} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <text x={CX} y={CY - 3} textAnchor="middle" fontSize="12.5" fill="#04121a" style={{ fontFamily: "var(--font-display)", fontWeight: 700 }}>DECIDE</text>
          <text x={CX} y={CY + 12} textAnchor="middle" fontSize="8.5" letterSpacing="1.5" fill="rgba(4,18,26,0.75)" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>ONE PATH</text>

          {/* ── destinations ── */}
          {destPos.map((d, i) => {
            const on = i === decision.dest;
            return (
              <g key={d.key}>
                <line x1={CX} y1={CY + R_BRAIN} x2={d.x} y2={DEST_Y - 20} stroke={on ? d.color : "rgba(255,255,255,0.07)"} strokeWidth={on ? 1.4 : 1} opacity={on ? 0.8 : 0.5} />
                <motion.g animate={{ opacity: on ? 1 : 0.55 }} transition={{ duration: 0.3 }}>
                  <rect
                    x={d.x - 46} y={DEST_Y - 16} width="92" height="42" rx="11"
                    fill={on ? `${d.color}1f` : "rgba(255,255,255,0.03)"}
                    stroke={on ? d.color : "rgba(255,255,255,0.09)"} strokeWidth="1"
                  />
                  <circle cx={d.x - 30} cy={DEST_Y + 5} r="3.5" fill={d.color} />
                  <text x={d.x - 20} y={DEST_Y - 1} fontSize="11" fill="#ffffff" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>{d.label}</text>
                  <text x={d.x - 20} y={DEST_Y + 13} fontSize="8.5" fill="#8a97ad" style={{ fontFamily: "var(--font-display)" }}>{d.note}</text>
                </motion.g>
                {on && !reduce && (
                  <motion.rect
                    key={`p-${decision.id}`} x={d.x - 46} y={DEST_Y - 16} width="92" height="42" rx="11" fill="none" stroke={d.color} strokeWidth="1.5"
                    initial={{ opacity: 0.8, scale: 1 }} animate={{ opacity: 0, scale: 1.08 }} transition={{ duration: 0.8 }}
                    style={{ transformOrigin: `${d.x}px ${DEST_Y + 5}px` }}
                  />
                )}
              </g>
            );
          })}
        </svg>
      </motion.div>
    </div>
  );
}
