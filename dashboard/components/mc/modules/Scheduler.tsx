"use client";

import { useMC } from "../lib/provider";
import { ago } from "../lib/format";
import { C, MONO, Panel, statusColor } from "../ui/kit";

export function Scheduler() {
  const { data } = useMC();
  const p = data.scheduler.placements;
  const acts = data.scheduler.actions;
  return (
    <div className="grid gap-3.5 lg:grid-cols-3">
      <Panel title="Workload placement" className="lg:col-span-2">
        <div className="flex flex-col gap-2">
          {p.map((g) => (
            <div key={g.gpu} className="flex items-center gap-3">
              <span className="w-16 text-[11px]" style={{ color: C.text, fontFamily: MONO }}>{g.gpu}</span>
              <span className="w-16 text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>{g.tier}</span>
              <div className="flex-1 overflow-hidden rounded-full" style={{ height: 8, background: "rgba(148,163,184,0.12)" }}>
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${g.util}%`, background: statusColor(g.status) }} />
              </div>
              <span className="w-12 text-right text-[11px] tabular-nums" style={{ color: C.muted, fontFamily: MONO }}>{g.util}%</span>
              <span className="w-14 text-right text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>j:{g.jobs} q:{g.queue}</span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Scheduler actions">
        <div className="flex flex-col gap-1.5">
          {acts.length ? acts.map((a, i) => (
            <div key={i} className="flex items-start gap-2 rounded-md border px-2.5 py-2" style={{ borderColor: C.border }}>
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: statusColor(a.kind) }} />
              <span className="flex-1 text-[11.5px]" style={{ color: C.text }}>{a.text}</span>
              <span className="text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>{ago(a.ageS)}</span>
            </div>
          )) : <div className="py-4 text-center text-[11px]" style={{ color: C.faint, fontFamily: MONO }}>scheduler quiet</div>}
        </div>
      </Panel>
    </div>
  );
}
