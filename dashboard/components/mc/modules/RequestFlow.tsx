"use client";

import { motion } from "framer-motion";
import { useMC } from "../lib/provider";
import { C, Icon, MONO, Panel, Td, Th, statusColor } from "../ui/kit";
import type { Path } from "../lib/types";

const STAGES = [
  { k: "in", label: "Incoming", icon: "activity" },
  { k: "gw", label: "Gateway", icon: "flow" },
  { k: "exact", label: "Exact Cache", icon: "bolt" },
  { k: "sem", label: "Semantic Cache", icon: "vector" },
  { k: "diff", label: "Difficulty", icon: "gauge" },
  { k: "route", label: "AI Router", icon: "route" },
  { k: "gpu", label: "GPU Tier", icon: "chip" },
  { k: "llm", label: "LLM", icon: "cpu" },
  { k: "resp", label: "Response", icon: "external" },
];

const PATH_COLOR: Record<Path, string> = { exact: C.healthy, semantic: "#a371f7", gpu: C.accent };
// where each path exits the pipeline (index into STAGES)
const PATH_EXIT: Record<Path, number> = { exact: 2, semantic: 3, gpu: 8 };

export function RequestFlow() {
  const { data } = useMC();
  const k = data.kpis;

  // deterministic-ish packet set from recent decisions
  const packets = data.feed.slice(0, 10).map((f, i) => ({ id: f.id, path: f.path, delay: (i % 8) * 0.55 }));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        <Mini label="req/s" value={k.rps.toLocaleString()} color={C.accent} />
        <Mini label="exact %" value={`${k.exactHitPct}`} color={C.healthy} />
        <Mini label="semantic %" value={`${k.semanticHitPct}`} color="#a371f7" />
        <Mini label="gpu %" value={`${Math.round(100 - k.cacheHitPct)}`} color={C.accent} />
        <Mini label="p95" value={`${k.p95}ms`} color={C.warning} />
        <Mini label="queue" value={`${k.queueDepth}`} color={C.text} />
      </div>

      <Panel title="Live decision pipeline" right={<Legend />}>
        {/* stage nodes */}
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1">
          {STAGES.map((s, i) => (
            <div key={s.k} className="flex items-center gap-1">
              <div className="flex w-[74px] shrink-0 flex-col items-center gap-1">
                <div className="grid h-9 w-9 place-items-center rounded-lg border" style={{ borderColor: C.border, background: C.panel2, color: C.muted }}>
                  <Icon name={s.icon} className="h-4 w-4" />
                </div>
                <span className="text-center text-[9.5px] leading-tight" style={{ color: C.faint, fontFamily: MONO }}>{s.label}</span>
              </div>
              {i < STAGES.length - 1 && <div className="h-[2px] w-4 shrink-0 rounded" style={{ background: C.border }} />}
            </div>
          ))}
        </div>

        {/* animated track */}
        <div className="relative mt-2 h-10 overflow-hidden rounded-md border" style={{ borderColor: C.border, background: "rgba(148,163,184,0.04)" }}>
          {packets.map((p) => {
            const exitPct = (PATH_EXIT[p.path] / (STAGES.length - 1)) * 100;
            return (
              <motion.span
                key={p.id}
                className="absolute top-1/2 h-2.5 w-2.5 rounded-full"
                style={{ background: PATH_COLOR[p.path], boxShadow: `0 0 8px ${PATH_COLOR[p.path]}` }}
                initial={{ left: "0%", y: "-50%", opacity: 0 }}
                animate={{ left: [`0%`, `${exitPct}%`], opacity: [0, 1, 1, 0] }}
                transition={{ duration: 2.4, delay: p.delay, repeat: Infinity, ease: "linear" }}
              />
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-[9.5px]" style={{ color: C.faint, fontFamily: MONO }}>
          <span>exact & semantic hits exit before any GPU is touched</span>
          <span>{Math.round(100 - k.cacheHitPct)}% reach the GPU tier</span>
        </div>
      </Panel>

      <Panel title="Live request timeline" pad={false}>
        <div className="overflow-x-auto px-3.5 py-2">
          <table className="w-full min-w-[680px]">
            <thead><tr>{["decision", "tier", "latency", "cost", "similarity", "gpu", "reason"].map((h) => <Th key={h}>{h}</Th>)}</tr></thead>
            <tbody>
              {data.feed.slice(0, 12).map((e) => (
                <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ borderTop: `1px solid ${C.border}` }}>
                  <Td><span className="inline-flex items-center gap-1.5" style={{ color: PATH_COLOR[e.path] }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: PATH_COLOR[e.path] }} />{e.path}</span></Td>
                  <Td className="text-[color:var(--m)]"><span style={{ color: C.muted }}>{e.tier}</span></Td>
                  <Td>{e.latencyMs} ms</Td>
                  <Td><span style={{ color: e.costUsd > 0 ? C.text : C.faint }}>${e.costUsd.toFixed(4)}</span></Td>
                  <Td><span style={{ color: C.faint }}>{e.similarity ? e.similarity.toFixed(2) : "—"}</span></Td>
                  <Td><span style={{ color: C.muted }}>{e.gpu}</span></Td>
                  <Td><span style={{ color: C.faint }}>{e.reason}</span></Td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function Mini({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-lg border px-3 py-2.5" style={{ borderColor: C.border, background: C.panel }}>
      <div className="text-[10px] uppercase tracking-[0.06em]" style={{ color: C.faint, fontFamily: MONO }}>{label}</div>
      <div className="mt-0.5 text-[16px] font-semibold tabular-nums" style={{ color, fontFamily: MONO }}>{value}</div>
    </div>
  );
}

function Legend() {
  return (
    <div className="flex gap-3 text-[10px]" style={{ fontFamily: MONO }}>
      {(["exact", "semantic", "gpu"] as Path[]).map((p) => (
        <span key={p} className="flex items-center gap-1" style={{ color: C.muted }}><span className="h-2 w-2 rounded-full" style={{ background: PATH_COLOR[p] }} />{p}</span>
      ))}
    </div>
  );
}
