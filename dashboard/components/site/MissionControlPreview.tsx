"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

type FeedItem = { id: number; kind: "exact" | "semantic" | "gpu"; ms: number };
const KINDS = { exact: { label: "Exact cache hit · GPU skipped", c: "#34d399" }, semantic: { label: "Semantic hit 94% · GPU skipped", c: "#a78bfa" }, gpu: { label: "Routed → GPU inference", c: "#22d3ee" } } as const;

export function MissionControlPreview() {
  const reduce = useReducedMotion();
  const [kpi, setKpi] = useState({ rps: 1180, cache: 86.4, saved: 12840, cost: 48210 });
  const [tel, setTel] = useState({ lat: 12, queue: 3, gpu: 74, mem: 62 });
  const [gpus, setGpus] = useState(["healthy", "busy", "draining", "healthy"]);
  const feedRef = useRef(0);
  const [feed, setFeed] = useState<FeedItem[]>([]);

  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => {
      setKpi((p) => ({
        rps: Math.max(820, Math.min(1620, p.rps + Math.round((Math.random() - 0.5) * 80))),
        cache: Math.max(82, Math.min(94, +(p.cache + (Math.random() - 0.5) * 0.8).toFixed(1))),
        saved: p.saved + Math.floor(Math.random() * 6) + 2,
        cost: p.cost + Math.floor(Math.random() * 30) + 8,
      }));
      setTel({ lat: 8 + Math.floor(Math.random() * 12), queue: Math.floor(Math.random() * 6), gpu: 60 + Math.floor(Math.random() * 30), mem: 55 + Math.floor(Math.random() * 20) });
      const kinds: FeedItem["kind"][] = ["exact", "semantic", "gpu", "exact", "gpu"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const item: FeedItem = { id: feedRef.current++, kind, ms: kind === "gpu" ? 40 + Math.floor(Math.random() * 90) : 6 + Math.floor(Math.random() * 20) };
      setFeed((f) => [item, ...f].slice(0, 5));
      if (Math.random() > 0.85) setGpus((g) => g.map((s) => (Math.random() > 0.7 ? (s === "healthy" ? "busy" : "healthy") : s)));
    }, 1400);
    return () => clearInterval(id);
  }, [reduce]);

  const ledColor = (s: string) => (s === "healthy" ? "#34d399" : s === "busy" ? "#fbbf24" : "#f87171");

  return (
    <motion.div whileHover={reduce ? undefined : { scale: 1.012 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}
      className="group relative w-full overflow-hidden rounded-2xl border border-white/12 bg-[#080c14]/90 shadow-[0_30px_80px_rgba(0,0,0,0.5)] backdrop-blur-xl">
      {/* glass reflection sweep on hover */}
      <div className="pointer-events-none absolute -inset-y-10 -left-1/3 w-1/3 -rotate-12 bg-white/[0.05] blur-xl transition-transform duration-700 group-hover:translate-x-[380%]" />

      {/* window chrome */}
      <div className="flex items-center gap-2 border-b border-white/8 bg-white/[0.02] px-4 py-2.5">
        <span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span>
        <span className="ml-2 text-[12px] text-[#8fa2ba]" style={{ fontFamily: MONO }}>cachemind · mission-control</span>
        <span className="ml-auto flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300" style={{ fontFamily: MONO }}>
          <i className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> DEMO · LIVE
        </span>
      </div>

      <div className="grid gap-3 p-4">
        {/* KPI row */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Kpi label="requests/sec" value={kpi.rps.toLocaleString()} tone="#67e8f9" />
          <Kpi label="cache hit" value={`${kpi.cache}%`} tone="#a78bfa" />
          <Kpi label="GPU saved" value={kpi.saved.toLocaleString()} tone="#34d399" />
          <Kpi label="cost saved" value={`$${kpi.cost.toLocaleString()}`} tone="#67e8f9" />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {/* live request feed */}
          <Widget title="LIVE REQUEST FEED">
            <div className="flex flex-col gap-1.5">
              {(feed.length ? feed : [{ id: -1, kind: "exact", ms: 12 } as FeedItem]).map((f) => (
                <motion.div key={f.id} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-1.5">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: KINDS[f.kind].c }} />
                  <span className="truncate text-[11px] text-[#c6d0e0]" style={{ fontFamily: MONO }}>{KINDS[f.kind].label}</span>
                  <span className="ml-auto text-[11px] tabular-nums" style={{ fontFamily: MONO, color: KINDS[f.kind].c }}>{f.ms} ms</span>
                </motion.div>
              ))}
            </div>
          </Widget>

          {/* mini GPU cluster */}
          <Widget title="GPU CLUSTER">
            <div className="grid grid-cols-2 gap-2">
              {gpus.map((s, i) => (
                <div key={i} className="flex items-center justify-between rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-1.5">
                  <span className="text-[11px] text-white" style={{ fontFamily: MONO }}>GPU-0{i + 1}</span>
                  <span className="flex items-center gap-1.5 text-[10px]" style={{ fontFamily: MONO, color: ledColor(s) }}>
                    <motion.i className="h-1.5 w-1.5 rounded-full" style={{ background: ledColor(s) }} animate={reduce ? undefined : { opacity: [1, 0.4, 1] }} transition={{ duration: 1.4, repeat: Infinity }} />
                    {s}
                  </span>
                </div>
              ))}
            </div>
          </Widget>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {/* cost graph */}
          <Widget title="COST · WITHOUT vs WITH">
            <div className="flex items-end gap-3 pt-1">
              <Bar h={68} c="#f87171" label="without" />
              <Bar h={22} c="#34d399" label="with" />
              <div className="ml-auto self-center text-right">
                <div className="text-[15px] font-semibold text-emerald-300" style={{ fontFamily: MONO }}>−86%</div>
                <div className="text-[9.5px] text-[#7c8ea6]">GPU cost</div>
              </div>
            </div>
          </Widget>

          {/* cache distribution */}
          <Widget title="CACHE DISTRIBUTION">
            <div className="mt-1 flex h-4 overflow-hidden rounded-full">
              <span style={{ width: "42%", background: "#22d3ee" }} /><span style={{ width: "33%", background: "#a78bfa" }} /><span style={{ width: "25%", background: "#334155" }} />
            </div>
            <div className="mt-2 flex justify-between text-[9.5px]" style={{ fontFamily: MONO }}>
              <span className="text-[#67e8f9]">exact 42%</span><span className="text-[#a78bfa]">semantic 33%</span><span className="text-[#94a3b8]">gpu 25%</span>
            </div>
          </Widget>

          {/* cluster health */}
          <Widget title="CLUSTER HEALTH">
            <div className="flex items-center gap-3">
              <div className="relative grid h-14 w-14 place-items-center">
                <svg viewBox="0 0 36 36" className="h-14 w-14 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" /><circle cx="18" cy="18" r="15" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="94" strokeDashoffset="3" strokeLinecap="round" /></svg>
                <span className="absolute text-[13px] font-semibold text-white" style={{ fontFamily: MONO }}>97%</span>
              </div>
              <div className="text-[11px] leading-relaxed" style={{ fontFamily: MONO }}>
                <div className="text-[#c6d0e0]">8 active nodes</div>
                <div className="text-emerald-300">0 critical</div>
                <div className="text-[#7c8ea6]">1 draining</div>
              </div>
            </div>
          </Widget>
        </div>

        {/* telemetry footer — single line; fixed-width values so changing numbers don't reflow the row */}
        <div className="flex flex-nowrap items-center gap-x-3 overflow-hidden whitespace-nowrap border-t border-white/8 pt-3 text-[10px]" style={{ fontFamily: MONO }}>
          <div className="flex shrink-0 items-center gap-x-3">
            <Tel k="latency" v={`${tel.lat} ms`} w="3rem" /><Tel k="queue" v={`${tel.queue}`} w="0.9rem" /><Tel k="gpu" v={`${tel.gpu}%`} w="2rem" /><Tel k="memory" v={`${tel.mem}%`} w="2rem" /><Tel k="req/s" v={kpi.rps.toLocaleString()} w="2.6rem" />
          </div>
          <span className="ml-auto shrink-0 whitespace-nowrap text-[#5f7085]">FastAPI · Redis · FAISS · DCGM · Prometheus</span>
        </div>
      </div>
    </motion.div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5 transition-colors group-hover:border-white/15">
      <div className="text-[9.5px] tracking-[0.12em] text-[#5f7085]" style={{ fontFamily: MONO }}>{label.toUpperCase()}</div>
      <div className="mt-0.5 text-[17px] font-semibold tabular-nums" style={{ fontFamily: MONO, color: tone }}>{value}</div>
    </div>
  );
}
function Widget({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.015] p-3 transition-colors hover:border-cyan-400/25">
      <div className="mb-2 text-[10px] tracking-[0.14em] text-[#5f7085]" style={{ fontFamily: MONO }}>{title}</div>
      {children}
    </div>
  );
}
function Bar({ h, c, label }: { h: number; c: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="w-6 rounded-t" style={{ height: h, background: `linear-gradient(to top, ${c}, ${c}77)` }} />
      <span className="text-[9px] text-[#7c8ea6]" style={{ fontFamily: MONO }}>{label}</span>
    </div>
  );
}
function Tel({ k, v, w }: { k: string; v: string; w: string }) {
  return (
    <span className="whitespace-nowrap text-[#7c8ea6]">
      {k} <span className="inline-block text-left tabular-nums text-[#67e8f9]" style={{ minWidth: w }}>{v}</span>
    </span>
  );
}
