"use client";

import { useMC } from "../lib/provider";
import { usd } from "../lib/format";
import { Sparkline } from "../ui/charts";
import { C, Icon, Kpi, Meter, MONO, Panel, StatusPill, statusColor } from "../ui/kit";
import type { Gpu } from "../lib/types";

export function GpuCluster() {
  const { data } = useMC();
  const g = data.gpus;
  const avgUtil = Math.round(g.reduce((a, x) => a + x.utilPct, 0) / Math.max(1, g.length));
  const totalCost = g.reduce((a, x) => a + x.costPerHr, 0);
  const count = (s: string) => g.filter((x) => x.status === s).length;

  return (
    <div className="flex flex-col gap-3.5">
      {/* cluster summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Kpi label="GPUs online" value={`${g.filter((x) => x.status !== "offline").length}/${g.length}`} tone={C.text} />
        <Kpi label="Avg utilization" value={`${avgUtil}`} unit="%" tone={avgUtil > 82 ? C.warning : C.healthy} />
        <Kpi label="Busy" value={`${count("busy")}`} tone={C.busy} sub={`${count("idle")} idle`} />
        <Kpi label="Draining" value={`${count("draining")}`} tone={C.draining} sub={`${count("critical")} critical`} />
        <Kpi label="Queue depth" value={`${data.kpis.queueDepth}`} tone={C.text} />
        <Kpi label="GPU cost / hr" value={usd(totalCost)} tone={C.warning} sub="allocated" />
      </div>

      {/* topology by node */}
      <Panel title="Cluster topology" pad>
        <div className="flex flex-wrap gap-2">
          {[...new Set(g.map((x) => x.node))].map((node) => (
            <div key={node} className="rounded-md border p-2" style={{ borderColor: C.border }}>
              <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px]" style={{ color: C.muted, fontFamily: MONO }}><Icon name="k8s" className="h-3 w-3" />{node}</div>
              <div className="flex gap-1">
                {g.filter((x) => x.node === node).map((x) => (
                  <span key={x.id} title={`${x.id} · ${x.utilPct}%`} className="h-6 w-6 rounded" style={{ background: `${statusColor(x.status)}22`, border: `1px solid ${statusColor(x.status)}66` }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* GPU cards */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {g.map((x) => <GpuCard key={x.id} g={x} />)}
      </div>
    </div>
  );
}

function GpuCard({ g }: { g: Gpu }) {
  const c = statusColor(g.status);
  const rows: [string, number, string][] = [
    ["Util", g.utilPct, C.accent],
    ["Mem", g.memPct, g.memPct > 85 ? C.warning : "#a371f7"],
    ["Power", Math.round((g.powerW / g.powerCapW) * 100), C.healthy],
  ];
  return (
    <div className="rounded-lg border p-3" style={{ borderColor: `${c}44`, background: C.panel }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon name="chip" className="h-3.5 w-3.5" />
          <span className="text-[13px] font-semibold" style={{ color: C.text, fontFamily: MONO }}>{g.id}</span>
        </div>
        <StatusPill status={g.status} />
      </div>
      <div className="mt-0.5 text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>{g.model} · {g.tier} · health {g.healthPct}%</div>

      <div className="mt-2.5 h-8"><Sparkline data={g.spark.map((v) => ({ v }))} color={c} /></div>

      <div className="mt-1.5 flex flex-col gap-1.5">
        {rows.map(([label, v, tone]) => (
          <div key={label}>
            <div className="flex justify-between text-[10px]" style={{ fontFamily: MONO }}><span style={{ color: C.faint }}>{label}</span><span style={{ color: C.muted }}>{v}%</span></div>
            <Meter value={v} tone={tone} height={5} />
          </div>
        ))}
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-1 border-t pt-2 text-center text-[9.5px]" style={{ borderColor: C.border, fontFamily: MONO }}>
        <Cell label="TEMP" value={`${g.tempC}°`} warn={g.tempC > 80} />
        <Cell label="POWER" value={`${g.powerW}W`} />
        <Cell label="QUEUE" value={`${g.queue}`} warn={g.queue > 4} />
        <Cell label="ECC" value={`${g.eccErrors}`} warn={g.eccErrors > 10} />
      </div>
    </div>
  );
}

function Cell({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <div className="text-[11px] font-semibold tabular-nums" style={{ color: warn ? C.warning : C.text }}>{value}</div>
      <div style={{ color: C.faint }}>{label}</div>
    </div>
  );
}
