"use client";

import { useMC } from "../lib/provider";
import { usd } from "../lib/format";
import { AreaTrend } from "../ui/charts";
import { C, Kpi, Meter, MONO, Panel, Ring } from "../ui/kit";
import type { Tier } from "../lib/types";

const TIER_COLOR: Record<Tier, string> = { Economy: C.accent, Standard: "#a371f7", Premium: C.warning };
const TIER_META: Record<Tier, { model: string; cost: string; lat: string }> = {
  Economy: { model: "L4 · 7B", cost: "1×", lat: "40 ms" },
  Standard: { model: "A100 · 34B", cost: "5×", lat: "120 ms" },
  Premium: { model: "H100 · 120B", cost: "15×", lat: "300 ms" },
};

export function AiRouter() {
  const { data } = useMC();
  const r = data.router;
  const dist = r.dist.length ? r.dist : [{ tier: "Economy" as Tier, pct: 50 }, { tier: "Standard" as Tier, pct: 34 }, { tier: "Premium" as Tier, pct: 16 }];

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Difficulty score" value={`${r.difficulty}`} tone={C.accent} sub="LightGBM · 94.2% acc" />
        <Kpi label="Confidence" value={`${Math.round(r.confidence)}`} unit="%" tone={C.text} />
        <Kpi label="Live decision" value={r.decision} tone={TIER_COLOR[r.decision]} />
        <Kpi label="Saved by routing" value={usd(r.savedUsd, { compact: true })} tone={C.healthy} sub="today" />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        <Panel title="Difficulty classifier">
          <div className="flex flex-col items-center gap-2.5 py-2">
            <Ring value={r.difficulty * 100} tone={C.accent} size={104} label={`${r.difficulty}`} />
            <span className="rounded px-2.5 py-1 text-[11px] font-semibold" style={{ color: TIER_COLOR[r.decision], background: `${TIER_COLOR[r.decision]}18`, fontFamily: MONO }}>→ routed to {r.decision}</span>
            <span className="text-[10.5px]" style={{ color: C.faint, fontFamily: MONO }}>short · factual · low ambiguity</span>
          </div>
        </Panel>
        <Panel title="Traffic distribution by tier" className="lg:col-span-2">
          <div className="flex flex-col gap-3 pt-1">
            {dist.map((d) => {
              const m = TIER_META[d.tier];
              return (
                <div key={d.tier}>
                  <div className="mb-1 flex items-center justify-between text-[12px]" style={{ fontFamily: MONO }}>
                    <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full" style={{ background: TIER_COLOR[d.tier] }} /><span style={{ color: C.text }}>{d.tier}</span><span style={{ color: C.faint }}>{m.model}</span></span>
                    <span className="flex gap-4" style={{ color: C.muted }}><span>cost {m.cost}</span><span>lat {m.lat}</span><span style={{ color: TIER_COLOR[d.tier] }}>{d.pct}%</span></span>
                  </div>
                  <Meter value={d.pct} tone={TIER_COLOR[d.tier]} height={8} />
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      <Panel title="Routed throughput · req/s">
        <AreaTrend data={r.throughput} color={C.accent} label="req/s" height={160} />
      </Panel>
    </div>
  );
}
