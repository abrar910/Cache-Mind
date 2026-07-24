"use client";

import { useMC } from "../lib/provider";
import { trendPct, usd } from "../lib/format";
import { Donut, StackedCost } from "../ui/charts";
import { C, Kpi, Meter, MONO, Panel } from "../ui/kit";

export function CostAnalytics() {
  const { data } = useMC();
  const c = data.cost;
  const savedTrend = trendPct(data.series.cost);
  const withoutTotal = c.series.reduce((a, p) => a + p.without, 0);
  const withTotal = c.series.reduce((a, p) => a + p.with, 0);
  const reduction = withoutTotal > 0 ? Math.round(((withoutTotal - withTotal) / withoutTotal) * 100) : 0;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Saved · today" value={usd(c.today, { compact: true })} tone={C.healthy} delta={savedTrend} />
        <Kpi label="Saved · this week" value={usd(c.week, { compact: true })} tone={C.healthy} />
        <Kpi label="Projected · month" value={usd(c.projectedMonth, { compact: true })} tone={C.healthy} sub="at current rate" />
        <Kpi label="ROI multiple" value={`${c.roi}×`} tone={C.accent} sub="vs naive gateway" />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Panel title="GPU spend · without vs with CacheMind" className="lg:col-span-2">
          <StackedCost data={c.series} height={200} />
          <div className="mt-2 flex gap-5 text-[11px]" style={{ fontFamily: MONO }}>
            <span style={{ color: C.critical }}>■ without</span>
            <span style={{ color: C.healthy }}>■ with · −{reduction}% cost</span>
          </div>
        </Panel>
        <Panel title="Savings source">
          <Donut data={[
            { name: "GPU routing", value: c.gpuSavings, color: C.accent },
            { name: "Cache hits", value: c.cacheSavings, color: C.healthy },
          ]} />
          <div className="mt-2 space-y-1.5 text-[11px]" style={{ fontFamily: MONO }}>
            <Row label="GPU routing savings" value={usd(c.gpuSavings, { compact: true })} color={C.accent} />
            <Row label="Cache savings" value={usd(c.cacheSavings, { compact: true })} color={C.healthy} />
            <Row label="Cost avoided today" value={usd(c.avoidedToday, { compact: true })} color={C.text} />
          </div>
        </Panel>
      </div>

      <Panel title="Cost comparison">
        <div className="grid gap-4 sm:grid-cols-2">
          <Compare label="Without CacheMind" value={usd(withoutTotal, { compact: true })} tone={C.critical} pct={100} />
          <Compare label="With CacheMind" value={usd(withTotal, { compact: true })} tone={C.healthy} pct={Math.max(4, 100 - reduction)} />
        </div>
      </Panel>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return <div className="flex justify-between"><span className="flex items-center gap-1.5" style={{ color: C.muted }}><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</span><span style={{ color: C.text }}>{value}</span></div>;
}

function Compare({ label, value, tone, pct }: { label: string; value: string; tone: string; pct: number }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-[12px]" style={{ fontFamily: MONO }}><span style={{ color: C.muted }}>{label}</span><span className="font-semibold" style={{ color: tone }}>{value}</span></div>
      <Meter value={pct} tone={tone} height={10} />
    </div>
  );
}
