"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

const svgCls = "w-full max-w-[400px]";

/* ── 1 · Semantic Intelligence ── */
function Semantic() {
  const dots: [number, number][] = [[70, 80], [130, 190], [305, 90], [250, 225], [185, 55], [95, 235], [320, 195], [215, 140], [150, 115]];
  const near = [[215, 140], [150, 115], [130, 190]];
  const q: [number, number] = [190, 150];
  return (
    <svg viewBox="0 0 380 300" className={svgCls} style={{ overflow: "visible" }}>
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="rgba(125,211,252,0.5)" />)}
      {near.map(([x, y], i) => (
        <g key={i}>
          <motion.line x1={q[0]} y1={q[1]} x2={x} y2={y} stroke="#22d3ee" strokeWidth="1.4"
            animate={{ opacity: [0.2, 0.9, 0.2] }} transition={{ duration: 2.2, repeat: Infinity, delay: i * 0.4 }} />
          <circle cx={x} cy={y} r="4.5" fill="#22d3ee" />
        </g>
      ))}
      <circle cx={q[0]} cy={q[1]} r="24" fill="url(#semGlow)" opacity="0.6" />
      <defs><radialGradient id="semGlow"><stop offset="0%" stopColor="rgba(34,211,238,0.5)" /><stop offset="100%" stopColor="transparent" /></radialGradient></defs>
      <circle cx={q[0]} cy={q[1]} r="9" fill="#22d3ee" />
      <circle cx={q[0]} cy={q[1]} r="9" fill="none" stroke="#fff" strokeOpacity="0.4" />
      <g transform="translate(120,258)">
        <rect x="0" y="0" width="140" height="30" rx="15" fill="rgba(34,211,238,0.12)" stroke="rgba(34,211,238,0.4)" />
        <circle cx="18" cy="15" r="4" fill="#22d3ee" />
        <text x="34" y="19" fontSize="12" fill="#cfeffb" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>0.94 match → cache</text>
      </g>
    </svg>
  );
}

/* ── 2 · Cost-Aware Routing ── */
function Routing() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const seq = [0, 0, 1, 0, 2, 0, 1];
    let k = 0;
    const id = setInterval(() => { k = (k + 1) % seq.length; setT(seq[k]); }, 1300);
    return () => clearInterval(id);
  }, []);
  const tiers = [{ y: 66, name: "Economy", c: "#22d3ee" }, { y: 138, name: "Standard", c: "#a78bfa" }, { y: 210, name: "Premium", c: "#f59e0b" }];
  return (
    <svg viewBox="0 0 380 300" className={svgCls} style={{ overflow: "visible" }}>
      <circle cx="60" cy="150" r="10" fill="#7dd3fc" />
      <text x="60" y="176" textAnchor="middle" fontSize="10" fill="#8a97ad">request</text>
      {tiers.map((ti, i) => {
        const on = t === i;
        return (
          <g key={i}>
            <line x1="70" y1="150" x2="250" y2={ti.y + 22} stroke={on ? ti.c : "rgba(255,255,255,0.08)"} strokeWidth={on ? 2.2 : 1.2} />
            {on && (
              <motion.circle r="3.5" fill={ti.c}
                initial={{ cx: 70, cy: 150 }} animate={{ cx: 250, cy: ti.y + 22 }} transition={{ duration: 0.8, repeat: Infinity }} />
            )}
            <motion.rect x="250" y={ti.y} width="104" height="44" rx="10"
              animate={{ opacity: on ? 1 : 0.4 }}
              fill={on ? `${ti.c}1f` : "rgba(255,255,255,0.03)"} stroke={on ? ti.c : "rgba(255,255,255,0.1)"} strokeWidth="1" />
            <text x="266" y={ti.y + 20} fontSize="12" fill="#fff" style={{ fontFamily: "var(--font-display)", fontWeight: 600 }}>{ti.name}</text>
            <text x="266" y={ti.y + 35} fontSize="9.5" fill="#8a97ad">{i === 0 ? "7B · 1×" : i === 1 ? "34B · 5×" : "120B · 15×"}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ── 3 · Predictive Scaling ── */
function Predictive() {
  return (
    <svg viewBox="0 0 380 300" className={svgCls} style={{ overflow: "visible" }}>
      <defs><linearGradient id="pArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="rgba(34,211,238,0.3)" /><stop offset="100%" stopColor="transparent" /></linearGradient></defs>
      {[60, 110, 160].map((y) => <line key={y} x1="20" y1={y} x2="360" y2={y} stroke="rgba(255,255,255,0.05)" />)}
      <motion.path d="M20 150 L80 138 L140 145 L200 108 L240 92" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4 }} />
      <path d="M20 150 L80 138 L140 145 L200 108 L240 92 L240 180 L20 180 Z" fill="url(#pArea)" opacity="0.7" />
      <motion.path d="M240 92 L290 60 L340 40" fill="none" stroke="#a78bfa" strokeWidth="2.4" strokeDasharray="5 5" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 1 }} />
      <motion.circle cx="290" cy="60" r="4" fill="#a78bfa" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.6 }} />
      {/* warming pods */}
      {Array.from({ length: 6 }).map((_, i) => (
        <motion.rect key={i} x={22 + i * 40} y="210" width="30" height="30" rx="6"
          fill="rgba(167,139,250,0.15)" stroke="rgba(167,139,250,0.4)"
          animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.22 }} />
      ))}
      <text x="22" y="262" fontSize="10.5" fill="#a78bfa">pre-warming pods · spike in ~90s</text>
    </svg>
  );
}

/* ── 4 · Failure-Aware Scheduling ── */
function Failure() {
  const risky = 5;
  return (
    <div className="grid w-full max-w-[340px] grid-cols-3 gap-3">
      {Array.from({ length: 9 }).map((_, i) => {
        const bad = i === risky;
        const c = bad ? "#f87171" : "#34d399";
        return (
          <motion.div key={i} className="relative rounded-xl border bg-white/[0.03] p-3" style={{ borderColor: `${c}55`, opacity: bad ? 0.6 : 1 }}
            animate={bad ? { opacity: [0.5, 0.7, 0.5] } : undefined} transition={{ duration: 1.4, repeat: Infinity }}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-[#c6d0e0]" style={{ fontFamily: "var(--font-display)" }}>gpu-{i}</span>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full" style={{ background: c }} animate={{ width: bad ? "16%" : "72%" }} transition={{ duration: 0.6 }} />
            </div>
            {bad && <span className="absolute -top-2 right-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[8px] font-semibold text-red-300">drained</span>}
          </motion.div>
        );
      })}
      <div className="col-span-3 mt-1 flex items-center justify-center gap-2 text-[11px] text-[#8a97ad]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" /> traffic avoids risky nodes automatically
      </div>
    </div>
  );
}

/* ── 5 · Mission Control Dashboard ── */
function Dashboard() {
  const [cost, setCost] = useState(48210);
  const [hit, setHit] = useState(86.4);
  useEffect(() => {
    const id = setInterval(() => {
      setCost((c) => c + Math.floor(Math.random() * 40) + 12);
      setHit((h) => Math.max(84, Math.min(89, h + (Math.random() - 0.5) * 0.4)));
    }, 900);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid w-full max-w-[380px] grid-cols-2 gap-3">
      <Tile label="cost saved"><span className="text-[1.5rem] font-semibold tabular-nums text-cyan-300" style={{ fontFamily: "var(--font-display)" }}>${cost.toLocaleString()}</span></Tile>
      <Tile label="cache hit"><span className="text-[1.5rem] font-semibold tabular-nums text-white" style={{ fontFamily: "var(--font-display)" }}>{hit.toFixed(1)}%</span></Tile>
      <Tile label="p95 latency">
        <svg viewBox="0 0 120 40" className="w-full"><motion.path d="M2 30 L20 24 L38 28 L56 16 L74 22 L92 12 L118 18" fill="none" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round"
          animate={{ pathLength: [0, 1] }} transition={{ duration: 2, repeat: Infinity }} /></svg>
      </Tile>
      <Tile label="GPU utilization">
        <div className="flex items-end gap-1.5 pt-1">
          {[0.5, 0.8, 0.35, 0.65, 0.9].map((h, i) => (
            <motion.div key={i} className="w-2.5 rounded-sm bg-cyan-400/70" animate={{ height: [`${h * 22}px`, `${h * 34}px`, `${h * 22}px`] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.15 }} />
          ))}
        </div>
      </Tile>
    </div>
  );
}
function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-2 text-[10.5px] tracking-wide text-[#6b7891]">{label}</div>
      <div className="flex h-11 items-center">{children}</div>
    </div>
  );
}

const SCENES = [Semantic, Routing, Predictive, Failure, Dashboard];

export function CapabilityScene({ active }: { active: number }) {
  const reduce = useReducedMotion();
  const Comp = SCENES[Math.max(0, Math.min(4, active))];
  if (reduce) {
    return <div className="absolute inset-0 flex items-center justify-center p-6"><Comp /></div>;
  }
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={active}
        initial={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.97, filter: "blur(6px)" }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 flex items-center justify-center p-6"
      >
        <Comp />
      </motion.div>
    </AnimatePresence>
  );
}
