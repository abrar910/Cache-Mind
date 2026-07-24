"use client";

import { useMC } from "../lib/provider";
import { ago, trendPct, usd } from "../lib/format";
import { AreaTrend, Donut, MultiLine, Sparkline } from "../ui/charts";
import { C, Icon, Kpi, Meter, MONO, Panel, Ring, statusColor } from "../ui/kit";

export function Overview() {
  const { data } = useMC();
  const k = data.kpis;
  const healthPct = Math.round((k.healthyNodes / Math.max(1, k.totalNodes)) * 100);
  const d = {
    rps: trendPct(data.series.rps),
    cache: trendPct(data.series.cacheHit),
    sem: trendPct(data.series.semanticHit),
    util: trendPct(data.series.gpuUtil),
    saved: trendPct(data.series.cost),
    lat: trendPct(data.series.latency),
  };

  return (
    <div className="flex flex-col gap-3.5">
      {/* KPI grid — enterprise metric row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <Kpi label="Requests / sec" value={k.rps.toLocaleString()} tone={C.text} delta={d.rps} spark={<Sparkline data={data.series.rps} color={C.accent} />} />
        <Kpi label="Cache hit ratio" value={`${k.cacheHitPct}`} unit="%" tone={C.healthy} delta={d.cache} spark={<Sparkline data={data.series.cacheHit} color={C.healthy} />} />
        <Kpi label="Semantic cache hit" value={`${k.semanticHitPct}`} unit="%" tone="#a371f7" delta={d.sem} spark={<Sparkline data={data.series.semanticHit} color="#a371f7" />} />
        <Kpi label="GPU calls saved" value={k.gpuSavedReqs.toLocaleString()} tone={C.text} sub="exact + semantic" />
        <Kpi label="Cost saved · today" value={usd(k.moneySavedToday, { compact: true })} tone={C.healthy} delta={d.saved} sub={`${usd(k.moneySavedTotal, { compact: true })} all-time`} />
        <Kpi label="Latency p50" value={`${k.p50}`} unit="ms" tone={C.healthy} />
        <Kpi label="Latency p95" value={`${k.p95}`} unit="ms" tone={C.warning} delta={d.lat} deltaInvert spark={<Sparkline data={data.series.latency} color={C.warning} />} />
        <Kpi label="GPU utilization" value={`${k.gpuUtilPct}`} unit="%" tone={C.warning} delta={d.util} spark={<Sparkline data={data.series.gpuUtil} color={C.warning} />} />
        <Kpi label="GPU queue" value={`${k.queueDepth}`} tone={k.queueDepth > 12 ? C.warning : C.text} sub="fleet total" />
        <Kpi label="GPU memory" value={`${k.gpuMemPct}`} unit="%" tone={k.gpuMemPct > 85 ? C.warning : "#a371f7"} sub="avg" />
        <Kpi label="GPU temperature" value={`${k.gpuTempC}`} unit="°C" tone={k.gpuTempC > 80 ? C.critical : C.text} sub="avg" />
        <Kpi label="GPU power" value={`${(k.gpuPowerW / 1000).toFixed(1)}`} unit="kW" tone={C.text} sub="fleet draw" />
        <Kpi label="Active GPUs" value={`${k.activeGpus}/${k.totalNodes}`} tone={C.text} sub={`${k.healthyNodes} healthy`} />
      </div>

      {/* trends + rollups */}
      <div className="grid gap-3.5 lg:grid-cols-3">
        <Panel title="Request throughput · req/s" className="lg:col-span-2">
          <AreaTrend data={data.series.rps} color={C.accent} label="req/s" height={170} />
        </Panel>
        <Panel title="Cluster health">
          <div className="flex items-center gap-4">
            <Ring value={healthPct} tone={healthPct >= 90 ? C.healthy : C.warning} size={92} />
            <div className="flex flex-col gap-1.5 text-[11.5px]" style={{ fontFamily: MONO }}>
              <HealthRow n={data.gpus.filter((g) => g.status === "healthy" || g.status === "idle").length} label="healthy" color={C.healthy} />
              <HealthRow n={data.gpus.filter((g) => g.status === "busy").length} label="busy" color={C.busy} />
              <HealthRow n={data.gpus.filter((g) => g.status === "draining").length} label="draining" color={C.draining} />
              <HealthRow n={data.gpus.filter((g) => g.status === "critical").length} label="critical" color={C.critical} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Panel title="Latency percentiles · ms" className="lg:col-span-2">
          <MultiLine data={data.perf.latency} unit=" ms" lines={[
            { key: "p50", color: C.healthy, label: "p50" },
            { key: "p95", color: C.warning, label: "p95" },
            { key: "p99", color: C.critical, label: "p99" },
          ]} />
        </Panel>
        <Panel title="Request disposition">
          <Donut data={[
            { name: "Exact cache", value: Math.round(k.exactHitPct * 10), color: C.healthy },
            { name: "Semantic cache", value: Math.round(k.semanticHitPct * 10), color: "#a371f7" },
            { name: "GPU inference", value: Math.round((100 - k.cacheHitPct) * 10), color: C.accent },
          ]} />
          <div className="mt-2 flex justify-between text-[10.5px]" style={{ fontFamily: MONO }}>
            <span style={{ color: C.healthy }}>exact {k.exactHitPct}%</span>
            <span style={{ color: "#a371f7" }}>semantic {k.semanticHitPct}%</span>
            <span style={{ color: C.accent }}>gpu {Math.round(100 - k.cacheHitPct)}%</span>
          </div>
        </Panel>
      </div>

      {/* alerts + insights rails */}
      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel title="Active alerts" right={<span className="text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>{data.alerts.length} total</span>}>
          <div className="flex flex-col gap-1.5">
            {data.alerts.slice(0, 4).map((a) => (
              <div key={a.id} className="flex items-center gap-2.5 rounded-md border px-2.5 py-2" style={{ borderColor: C.border, borderLeft: `2px solid ${statusColor(a.severity)}` }}>
                <span className="rounded px-1 py-0.5 text-[9px] font-bold uppercase" style={{ color: statusColor(a.severity), background: `${statusColor(a.severity)}18`, fontFamily: MONO }}>{a.severity}</span>
                <span className="truncate text-[12px]" style={{ color: C.text }}>{a.title}</span>
                <span className="ml-auto text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>{ago(a.ageS)}</span>
              </div>
            ))}
            {data.alerts.length === 0 && <div className="py-4 text-center text-[11px]" style={{ color: C.faint, fontFamily: MONO }}>no active alerts</div>}
          </div>
        </Panel>
        <Panel title="AI insights" right={<span className="text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>CacheMind Engine</span>}>
          <div className="flex flex-col gap-1.5">
            {data.insights.slice(0, 4).map((ins) => (
              <div key={ins.id} className="flex items-start gap-2.5 rounded-md border px-2.5 py-2" style={{ borderColor: C.border }}>
                <span className="mt-0.5" style={{ color: C.accent }}><Icon name="spark" className="h-3.5 w-3.5" /></span>
                <span className="text-[12px] leading-snug" style={{ color: C.text }}>{ins.text}</span>
                <span className="ml-auto shrink-0 text-[10px] font-medium" style={{ color: C.healthy, fontFamily: MONO }}>{ins.impact}</span>
              </div>
            ))}
            {data.insights.length === 0 && <div className="py-4 text-center text-[11px]" style={{ color: C.faint, fontFamily: MONO }}>insights available in demo mode</div>}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function HealthRow({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      <span className="tabular-nums" style={{ color: C.text }}>{n}</span>
      <span style={{ color: C.faint }}>{label}</span>
    </div>
  );
}
