"use client";

import { useMC } from "../lib/provider";
import { C, Kpi, MONO, Panel, StatusPill } from "../ui/kit";

export function Network() {
  const { data } = useMC();
  const links = data.network.links;
  if (!links.length) {
    return <Panel title="Network"><div className="py-8 text-center text-[12px]" style={{ color: C.faint, fontFamily: MONO }}>Service-mesh topology is served by the demo/replay cluster model. Switch to Demo to inspect inter-service latency and bandwidth.</div></Panel>;
  }
  const avgLat = (links.reduce((a, l) => a + l.latencyMs, 0) / links.length).toFixed(2);
  const totalBw = Math.round(links.reduce((a, l) => a + l.bandwidthMbps, 0));
  const maxLoss = Math.max(...links.map((l) => l.packetLossPct));

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Service links" value={`${links.length}`} tone={C.text} />
        <Kpi label="Avg latency" value={avgLat} unit="ms" tone={C.healthy} />
        <Kpi label="Total bandwidth" value={`${(totalBw / 1000).toFixed(1)}`} unit="Gbps" tone={C.accent} />
        <Kpi label="Max packet loss" value={`${maxLoss}`} unit="%" tone={maxLoss > 0.04 ? C.warning : C.healthy} />
      </div>

      <Panel title="Service mesh · inter-service links">
        <div className="grid gap-2.5 lg:grid-cols-2">
          {links.map((l, i) => (
            <div key={i} className="rounded-md border p-3" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[12px]" style={{ color: C.text, fontFamily: MONO }}>
                  {l.from} <span style={{ color: C.faint }}>→</span> {l.to}
                </span>
                <StatusPill status={l.status} />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[10px]" style={{ fontFamily: MONO }}>
                <Stat label="LATENCY" value={`${l.latencyMs} ms`} />
                <Stat label="BANDWIDTH" value={`${l.bandwidthMbps} Mb`} />
                <Stat label="LOSS" value={`${l.packetLossPct}%`} warn={l.packetLossPct > 0.04} />
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div>
      <div className="text-[12px] font-semibold tabular-nums" style={{ color: warn ? C.warning : C.text }}>{value}</div>
      <div style={{ color: C.faint }}>{label}</div>
    </div>
  );
}
