"use client";

import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

type Kind = "neutral" | "accent" | "highlight";
type Node = { label: string; sub: string; kind: Kind; icon: React.ReactNode };

const COLOR: Record<Kind, string> = {
  neutral: "#94a3b8",
  accent: "#22d3ee",   // electric
  highlight: "#a78bfa", // premium
};

const NODES: Node[] = [
  { label: "User", sub: "incoming request", kind: "neutral", icon: <IconUser /> },
  { label: "Gateway", sub: "async · /v1 · CORS", kind: "accent", icon: <IconGateway /> },
  { label: "Semantic Cache", sub: "MiniLM + FAISS", kind: "accent", icon: <IconCache /> },
  { label: "AI Router", sub: "difficulty → tier", kind: "highlight", icon: <IconRouter /> },
  { label: "Prediction Engine", sub: "failure + demand", kind: "highlight", icon: <IconBrain /> },
  { label: "GPU Cluster", sub: "tiered pods", kind: "accent", icon: <IconCluster /> },
];

const CACHE_INDEX = 2;

export function NetworkFlow() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [hit, setHit] = useState(false);
  const [saved, setSaved] = useState(1240);

  // sequential "decision" sweep down the spine
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => {
      setActive((i) => {
        const next = (i + 1) % NODES.length;
        // when the sweep reaches the cache, sometimes it's a HIT → bypass the GPU
        if (next === CACHE_INDEX && Math.random() > 0.45) {
          setHit(true);
          setSaved((s) => s + Math.floor(Math.random() * 3) + 1);
          setTimeout(() => setHit(false), 1400);
        }
        return next;
      });
    }, 1250);
    return () => clearInterval(t);
  }, [reduce]);

  // mouse parallax tilt
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 110, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 110, damping: 18 });

  const onMove = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[420px]"
      style={{ perspective: 1300 }}
      onMouseMove={reduce ? undefined : onMove}
      onMouseLeave={reset}
    >
      {/* halo behind the instrument */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 blur-3xl"
        style={{ background: "radial-gradient(circle at 50% 38%, rgba(34,211,238,0.18), transparent 62%)" }}
      />

      <motion.div
        style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry, transformStyle: "preserve-3d" }}
        className="relative overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.025] p-3 backdrop-blur-2xl"
      >
        {/* instrument top sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

        {/* header */}
        <div className="mb-1 flex items-center justify-between px-2 pt-1.5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
            </span>
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#c6d0e0]" style={{ fontFamily: "var(--font-display)" }}>
              THE DECISION ENGINE
            </span>
          </div>
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] tracking-[0.16em] text-[#6b7891]">
            LIVE
          </span>
        </div>

        {/* body: left bypass rail + node column */}
        <div className="grid grid-cols-[26px_1fr] gap-1 px-1 pb-1">
          {/* bypass rail — the cache-hit shortcut that skips the GPU */}
          <BypassRail hit={hit} />

          <div className="flex flex-col">
            {NODES.map((n, i) => (
              <div key={n.label}>
                <NodeCard node={n} index={i} active={active === i} reduce={!!reduce} isHit={hit && i === CACHE_INDEX} />
                {i < NODES.length - 1 && <Connector color={COLOR[n.kind]} reduce={!!reduce} />}
              </div>
            ))}
          </div>
        </div>

        {/* footer live metrics */}
        <div className="mt-1 grid grid-cols-2 gap-2 border-t border-white/[0.06] px-3 py-2.5">
          <Metric label="cache hit ratio" value="86.4%" tone="#22d3ee" />
          <Metric label="GPU calls saved" value={saved.toLocaleString()} tone="#a78bfa" />
        </div>
      </motion.div>
    </div>
  );
}

function BypassRail({ hit }: { hit: boolean }) {
  return (
    <div className="relative flex justify-center">
      {/* the rail line runs from cache height back up to the top */}
      <div className="absolute left-1/2 top-[24%] h-[34%] w-px -translate-x-1/2 bg-gradient-to-t from-cyan-400/40 to-cyan-400/0" />
      {/* upward packet on a hit */}
      {hit && (
        <motion.span
          className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-cyan-300"
          style={{ boxShadow: "0 0 10px #22d3ee" }}
          initial={{ top: "58%", opacity: 0 }}
          animate={{ top: ["58%", "22%"], opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
      )}
      {/* tiny label */}
      <span
        className="absolute -left-1 top-[42%] origin-left -rotate-90 whitespace-nowrap text-[8px] tracking-[0.2em] text-cyan-300/70 transition-opacity duration-300"
        style={{ opacity: hit ? 1 : 0.25 }}
      >
        CACHE&nbsp;HIT
      </span>
    </div>
  );
}

function NodeCard({
  node,
  index,
  active,
  reduce,
  isHit,
}: {
  node: Node;
  index: number;
  active: boolean;
  reduce: boolean;
  isHit: boolean;
}) {
  const c = COLOR[node.kind];
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, x: 34, filter: "blur(6px)" }}
      animate={reduce ? undefined : { opacity: 1, x: 0, filter: "blur(0px)" }}
      transition={{ delay: 0.5 + index * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ scale: 1.025 }}
      className="relative flex items-center gap-3.5 rounded-2xl border px-3.5 py-3 backdrop-blur-xl"
      style={{
        borderColor: active ? c : "rgba(255,255,255,0.08)",
        background: "linear-gradient(180deg, rgba(255,255,255,0.045), rgba(255,255,255,0.015))",
        boxShadow: active ? `0 0 30px ${c}3a, inset 0 0 0 1px ${c}33` : "0 8px 26px rgba(0,0,0,0.32)",
      }}
    >
      {/* activation ripple */}
      {active && !reduce && (
        <motion.span
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{ boxShadow: `0 0 0 1px ${c}66` }}
          initial={{ opacity: 0.7, scale: 0.98 }}
          animate={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 1, repeat: Infinity }}
        />
      )}
      <div
        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
        style={{
          background: `linear-gradient(145deg, ${c}30, ${c}0f)`,
          color: c,
          boxShadow: `inset 0 0 0 1px ${c}40`,
        }}
      >
        {node.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-white" style={{ fontFamily: "var(--font-display)" }}>
            {node.label}
          </span>
          {isHit && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-cyan-300"
            >
              HIT · SKIP GPU
            </motion.span>
          )}
        </div>
        <div className="truncate text-[11px] text-[#8a97ad]">{node.sub}</div>
      </div>
      <span
        className="text-[10px] tabular-nums text-[#4f5c72]"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {String(index).padStart(2, "0")}
      </span>
    </motion.div>
  );
}

function Connector({ color, reduce }: { color: string; reduce: boolean }) {
  return (
    <div className="relative mx-auto h-6 w-px">
      <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0.16), rgba(255,255,255,0.03))" }} />
      {!reduce && (
        <motion.span
          className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full"
          style={{ background: color, boxShadow: `0 0 9px ${color}` }}
          initial={{ top: "-8%", opacity: 0 }}
          animate={{ top: ["-8%", "108%"], opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[15px] font-semibold tabular-nums text-white" style={{ fontFamily: "var(--font-display)", color: tone }}>
        {value}
      </span>
      <span className="text-[10px] tracking-wide text-[#6b7891]">{label}</span>
    </div>
  );
}

/* ---------------- inline line icons ---------------- */
function svg(children: React.ReactNode) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}
function IconUser() { return svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>); }
function IconGateway() { return svg(<><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></>); }
function IconCache() { return svg(<><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" /><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>); }
function IconRouter() { return svg(<><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M6 8.5v3c0 1 .8 2 2 2h8c1.2 0 2-1 2-2v-3M12 13.5v2" /></>); }
function IconBrain() { return svg(<><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5.8V15a3 3 0 0 0 4 2.8" /><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5.8V15a3 3 0 0 1-4 2.8" /><path d="M12 4v14" /></>); }
function IconCluster() { return svg(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>); }
