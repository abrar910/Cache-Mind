"use client";

import { useMC } from "../lib/provider";
import { C, MONO, Panel } from "../ui/kit";

export function Settings() {
  const { mode, env, cluster, timeRange } = useMC();
  const groups: { title: string; rows: [string, string][] }[] = [
    { title: "Intelligence", rows: [["Semantic similarity threshold", "0.85"], ["Router mode", "ml · LightGBM 94.2%"], ["Embedding model", "all-MiniLM-L6-v2"], ["Vector index", "FAISS · IVF"]] },
    { title: "Predictive ops", rows: [["Predictive loop interval", "1.5 s"], ["Failure-risk drain threshold", "0.80"], ["Forecaster", "Holt double-exp"], ["Failure model", "LightGBM · recall 0.92"]] },
    { title: "Platform", rows: [["Cache backend", "Redis + FAISS"], ["Metrics", "Prometheus · 5s scrape"], ["GPU telemetry", "NVIDIA DCGM"], ["Orchestration", "Kubernetes"]] },
    { title: "Session", rows: [["Mode", mode], ["Environment", env], ["Cluster", cluster], ["Time range", timeRange]] },
  ];
  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      {groups.map((g) => (
        <Panel key={g.title} title={g.title}>
          <div className="flex flex-col divide-y" style={{ borderColor: C.border }}>
            {g.rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-2.5 text-[12px]" style={{ fontFamily: MONO }}>
                <span style={{ color: C.muted }}>{k}</span>
                <span className="rounded border px-2 py-0.5 capitalize" style={{ color: C.text, borderColor: C.border, background: C.panel2 }}>{v}</span>
              </div>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}
