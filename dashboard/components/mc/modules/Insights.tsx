"use client";

import { useMC } from "../lib/provider";
import { C, Icon, MONO, Panel, Ring } from "../ui/kit";

const KIND: Record<string, { icon: string; color: string; label: string }> = {
  savings: { icon: "coin", color: C.healthy, label: "SAVINGS" },
  perf: { icon: "gauge", color: C.accent, label: "PERFORMANCE" },
  risk: { icon: "shield", color: C.critical, label: "RISK" },
  forecast: { icon: "activity", color: "#a371f7", label: "FORECAST" },
  tuning: { icon: "gear", color: C.warning, label: "TUNING" },
};

export function Insights() {
  const { data, mode } = useMC();
  if (mode === "live" && data.insights.length === 0) {
    return <Panel title="AI insights"><div className="py-8 text-center text-[12px]" style={{ color: C.faint, fontFamily: MONO }}>The insight engine narrates the demo/replay simulation. Switch to Demo to see it reason over the live cluster state.</div></Panel>;
  }
  return (
    <div className="flex flex-col gap-3.5">
      <Panel title="AI Insights" right={<span className="text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>the system explains itself · CacheMind Engine</span>}>
        <div className="grid gap-2.5 lg:grid-cols-2">
          {data.insights.map((ins) => {
            const meta = KIND[ins.kind] ?? KIND.perf;
            return (
              <div key={ins.id} className="flex items-start gap-3 rounded-lg border p-3.5" style={{ borderColor: C.border, background: C.panel }}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md" style={{ background: `${meta.color}18`, color: meta.color }}><Icon name={meta.icon} className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-[9.5px] font-semibold tracking-[0.1em]" style={{ color: meta.color, fontFamily: MONO }}>{meta.label}</div>
                  <div className="mt-1 text-[13px] leading-snug" style={{ color: C.text }}>{ins.text}</div>
                  <div className="mt-1.5 text-[11px]" style={{ color: C.muted, fontFamily: MONO }}>→ {ins.impact}</div>
                </div>
                <div className="shrink-0 text-center">
                  <Ring value={ins.confidence} size={44} tone={meta.color} label={`${ins.confidence}`} />
                  <div className="mt-0.5 text-[8.5px]" style={{ color: C.faint, fontFamily: MONO }}>CONF</div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
