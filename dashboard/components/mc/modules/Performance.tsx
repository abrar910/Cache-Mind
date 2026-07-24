"use client";

import { useMC } from "../lib/provider";
import { AreaTrend, MultiLine } from "../ui/charts";
import { C, Kpi, MONO, Panel } from "../ui/kit";

export function Performance() {
  const { data } = useMC();
  const p = data.perf;
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Latency p50" value={`${p.p50}`} unit="ms" tone={C.healthy} />
        <Kpi label="Latency p95" value={`${p.p95}`} unit="ms" tone={C.warning} />
        <Kpi label="Latency p99" value={`${p.p99}`} unit="ms" tone={C.critical} />
        <Kpi label="Throughput" value={data.kpis.rps.toLocaleString()} unit="req/s" tone={C.accent} />
      </div>

      <Panel title="Latency percentiles · ms">
        <MultiLine data={p.latency} height={220} unit=" ms" lines={[
          { key: "p50", color: C.healthy, label: "p50" },
          { key: "p95", color: C.warning, label: "p95" },
          { key: "p99", color: C.critical, label: "p99" },
        ]} />
      </Panel>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel title="Throughput · req/s"><AreaTrend data={p.throughput} color={C.accent} label="req/s" height={170} /></Panel>
        <Panel title="Latency breakdown">
          <div className="flex flex-col gap-3 pt-2 text-[12px]" style={{ fontFamily: MONO }}>
            {[["Cache latency", 4, C.healthy], ["Router latency", 2, "#a371f7"], ["GPU inference", p.p95, C.accent], ["System / network", 6, C.warning]].map(([l, v, c]) => (
              <div key={l as string}>
                <div className="mb-1 flex justify-between"><span style={{ color: C.muted }}>{l}</span><span style={{ color: C.text }}>{v} ms</span></div>
                <div className="overflow-hidden rounded-full" style={{ height: 7, background: "rgba(148,163,184,0.12)" }}><div className="h-full rounded-full" style={{ width: `${Math.min(100, (v as number) * 1.1)}%`, background: c as string }} /></div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
