"use client";

import { motion } from "framer-motion";
import { liveAt, PHASES, type BenchResult, type LiveMetrics } from "./engine";
import { GlassCard, MONO, P, SectionHead } from "./theme";
import { MultiLine } from "../mc/ui/charts";
import { Icon, Meter } from "../mc/ui/kit";

type Phase = "idle" | "running" | "done";

export function LoadTest({ phase, progress, live, result }: {
  phase: Phase; progress: number; live: LiveMetrics | null; result: BenchResult | null;
}) {
  if (typeof window !== "undefined") console.log("MC-PROBE " + JSON.stringify({ SectionHead: typeof SectionHead, GlassCard: typeof GlassCard, Icon: typeof Icon, Meter: typeof Meter, MultiLine: typeof MultiLine, motion: typeof motion }));
  const phaseIdx = phase === "done" ? PHASES.length - 1 : phase === "running" ? Math.min(PHASES.length - 1, Math.floor(progress * (PHASES.length - 1))) : -1;
  const badge = phase === "running" ? { t: "RUNNING", c: P.cyan } : phase === "done" ? { t: "COMPLETE", c: P.green } : { t: "IDLE", c: P.faint };
  const eff = phase === "done" ? 1 : progress;
  const series = result
    ? Array.from({ length: 30 }, (_, k) => {
        const l = liveAt(result, (k / 29) * eff);
        return { t: k, cache: +l.cacheHit.toFixed(1), gpu: +(100 - l.cacheHit).toFixed(1) };
      })
    : [];

  const tiles = [
    { label: "Active Users", icon: "users", value: live ? live.activeUsers.toLocaleString() : "—", tone: P.cyan },
    { label: "Requests / sec", icon: "activity", value: live ? live.rps.toLocaleString() : "—", tone: P.text },
    { label: "Avg Latency", icon: "gauge", value: live ? `${live.avgLatency.toFixed(0)} ms` : "—", tone: P.amber },
    { label: "Current Cache Hit", icon: "vector", value: live ? `${live.cacheHit.toFixed(1)}%` : "—", tone: P.green },
    { label: "GPU Requests", icon: "chip", value: live ? `${live.gpuRps}/s` : "—", tone: P.violet },
  ];

  return (
    <section id="loadtest">
      <SectionHead eyebrow="Live Load Testing" title="Benchmark under load"
        sub="A Locust-style load test drives virtual users through the CacheMind pipeline while metrics are collected in real time." />

      <div className="grid gap-4 lg:grid-cols-5">
        <GlassCard title="Benchmark timeline" className="lg:col-span-2" right={
          <span className="rounded-full border px-2 py-0.5 text-[10px] font-semibold" style={{ color: badge.c, borderColor: `${badge.c}44`, background: `${badge.c}14`, fontFamily: MONO }}>{badge.t}</span>
        }>
          <ol className="flex flex-col gap-0.5">
            {PHASES.map((label, i) => {
              const done = i < phaseIdx || phase === "done";
              const active = i === phaseIdx && phase === "running";
              const color = done ? P.green : active ? P.cyan : P.faint;
              return (
                <li key={label} className="flex items-center gap-2.5 rounded-lg px-2 py-[7px]" style={{ background: active ? "rgba(34,211,238,0.08)" : "transparent" }}>
                  <span className="grid h-4 w-4 place-items-center rounded-full" style={{ background: done ? P.green : "transparent", border: `1.5px solid ${color}`, color: "#04121a" }}>
                    {done ? <Icon name="check" className="h-2.5 w-2.5" /> : active ? <motion.span className="h-1.5 w-1.5 rounded-full" style={{ background: P.cyan }} animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }} /> : null}
                  </span>
                  <span className="text-[12px]" style={{ color: done || active ? P.text : P.faint, fontFamily: MONO }}>{label}</span>
                </li>
              );
            })}
          </ol>
        </GlassCard>

        <div className="lg:col-span-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-xl border p-3" style={{ borderColor: P.border, background: P.glass, backdropFilter: "blur(14px)" }}>
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.06em]" style={{ color: P.faint, fontFamily: MONO }}>
                  <Icon name={t.icon} className="h-3.5 w-3.5" />{t.label}
                </div>
                <div className="mt-1.5 text-[20px] font-semibold tabular-nums" style={{ color: t.tone, fontFamily: MONO }}>{t.value}</div>
              </div>
            ))}
            <div className="rounded-xl border p-3" style={{ borderColor: P.border, background: P.glass, backdropFilter: "blur(14px)" }}>
              <div className="text-[10px] uppercase tracking-[0.06em]" style={{ color: P.faint, fontFamily: MONO }}>Requests processed</div>
              <div className="mt-1.5 text-[20px] font-semibold tabular-nums" style={{ color: P.text, fontFamily: MONO }}>
                {result ? Math.round(result.requests * eff).toLocaleString() : "—"}
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-xl border p-3.5" style={{ borderColor: P.border, background: P.glass, backdropFilter: "blur(14px)" }}>
            <div className="mb-1.5 flex justify-between text-[11px]" style={{ fontFamily: MONO }}>
              <span style={{ color: P.muted }}>{phase === "done" ? "Benchmark complete" : phase === "running" ? PHASES[phaseIdx] : "Ready"}</span>
              <span style={{ color: P.text }}>{Math.round(eff * 100)}%</span>
            </div>
            <Meter value={eff * 100} tone={phase === "done" ? P.green : P.cyan} height={8} />
          </div>
        </div>
      </div>

      {/* live evidence chart */}
      <GlassCard title="Cache hit vs GPU load · during run" className="mt-4" right={
        <div className="flex gap-3 text-[10px]" style={{ fontFamily: MONO }}>
          <span className="flex items-center gap-1" style={{ color: P.green }}><span className="h-2 w-2 rounded-full" style={{ background: P.green }} />cache hit %</span>
          <span className="flex items-center gap-1" style={{ color: P.cyan }}><span className="h-2 w-2 rounded-full" style={{ background: P.cyan }} />gpu load %</span>
        </div>
      }>
        {series.length ? (
          <MultiLine data={series} height={180} unit="%" lines={[
            { key: "cache", color: P.green, label: "cache hit %" },
            { key: "gpu", color: P.cyan, label: "gpu load %" },
          ]} />
        ) : (
          <div className="grid h-[180px] place-items-center text-[11px]" style={{ color: P.faint, fontFamily: MONO }}>run a benchmark to plot the load curve</div>
        )}
      </GlassCard>
    </section>
  );
}
