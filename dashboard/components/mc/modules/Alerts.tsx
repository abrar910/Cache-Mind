"use client";

import { useState } from "react";
import { useMC } from "../lib/provider";
import { ago } from "../lib/format";
import { C, Icon, MONO, Panel, statusColor } from "../ui/kit";
import type { Severity } from "../lib/types";

const FILTERS: (Severity | "all")[] = ["all", "critical", "warning", "info"];

export function Alerts() {
  const { data } = useMC();
  const [filter, setFilter] = useState<Severity | "all">("all");
  const list = data.alerts.filter((a) => filter === "all" || a.severity === filter);
  const count = (s: Severity) => data.alerts.filter((a) => a.severity === s).length;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-3 gap-3">
        <Summary label="Critical" n={count("critical")} tone={C.critical} />
        <Summary label="Warning" n={count("warning")} tone={C.warning} />
        <Summary label="Info" n={count("info")} tone={C.info} />
      </div>

      <Panel title="Alert center" right={
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className="rounded px-2 py-0.5 text-[10.5px] capitalize" style={{ fontFamily: MONO, color: filter === f ? C.text : C.faint, background: filter === f ? "rgba(148,163,184,0.12)" : "transparent" }}>{f}</button>
          ))}
        </div>
      }>
        <div className="flex flex-col gap-1.5">
          {list.map((a) => {
            const tone = statusColor(a.severity);
            return (
              <div key={a.id} className="flex items-start gap-3 rounded-md border p-2.5" style={{ borderColor: C.border, borderLeft: `3px solid ${tone}` }}>
                <span className="mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase" style={{ color: tone, background: `${tone}18`, fontFamily: MONO }}>{a.severity}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium" style={{ color: C.text }}>{a.title}</div>
                  <div className="mt-0.5 text-[11px]" style={{ color: C.muted }}>→ {a.recommendation}</div>
                </div>
                <div className="shrink-0 text-right text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>
                  <div className="flex items-center gap-1"><Icon name="clock" className="h-3 w-3" />{ago(a.ageS)}</div>
                  <div className="mt-0.5">{a.source}</div>
                </div>
              </div>
            );
          })}
          {list.length === 0 && <div className="py-6 text-center text-[11px]" style={{ color: C.faint, fontFamily: MONO }}>no {filter === "all" ? "" : filter} alerts</div>}
        </div>
      </Panel>
    </div>
  );
}

function Summary({ label, n, tone }: { label: string; n: number; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border px-3.5 py-3" style={{ borderColor: C.border, background: C.panel }}>
      <span className="grid h-9 w-9 place-items-center rounded-md" style={{ background: `${tone}18`, color: tone }}><Icon name="bell" className="h-4 w-4" /></span>
      <div>
        <div className="text-[20px] font-semibold tabular-nums" style={{ color: tone, fontFamily: MONO }}>{n}</div>
        <div className="text-[10px] uppercase tracking-[0.06em]" style={{ color: C.faint, fontFamily: MONO }}>{label}</div>
      </div>
    </div>
  );
}
