"use client";

import { useEffect, useState } from "react";
import { useMC } from "../lib/provider";
import type { Mode } from "../lib/types";
import { C, Icon, MONO } from "../ui/kit";

const MODES: { k: Mode; label: string }[] = [{ k: "demo", label: "Demo" }, { k: "live", label: "Live" }, { k: "replay", label: "Replay" }];
const TIME_RANGES = ["Last 5m", "Last 15m", "Last 1h", "Last 6h", "Last 24h"];

function Select({ icon, value, options, onChange }: { icon: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11.5px]" style={{ borderColor: C.border, background: C.panel, color: C.muted, fontFamily: MONO }}>
      <span style={{ color: C.faint }}><Icon name={icon} className="h-3.5 w-3.5" /></span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="cursor-pointer bg-transparent outline-none" style={{ color: C.text }}>
        {options.map((o) => <option key={o} value={o} style={{ background: "#0d1117" }}>{o}</option>)}
      </select>
    </label>
  );
}

function ConnChip({ ok, label }: { ok: boolean; label: string }) {
  const c = ok ? C.healthy : C.critical;
  return (
    <span className="flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10.5px]" style={{ borderColor: C.border, color: c, fontFamily: MONO }}>
      <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: c }} />
      {label} {ok ? "connected" : "offline"}
    </span>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const { mode, setMode, env, setEnv, cluster, setCluster, timeRange, setTimeRange, connected, data } = useMC();
  const [now, setNow] = useState("");
  useEffect(() => {
    const t = () => setNow(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    t(); const id = setInterval(t, 1000); return () => clearInterval(id);
  }, []);

  const alertCount = data.alerts.filter((a) => a.severity !== "info").length;
  const globalOk = data.gpus.every((g) => g.status !== "critical");

  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-2 border-b px-3 py-2.5 backdrop-blur-xl" style={{ borderColor: C.border, background: "rgba(13,17,23,0.88)" }}>
      <button onClick={onMenu} className="grid h-8 w-8 place-items-center rounded-md lg:hidden" style={{ color: C.muted, border: `1px solid ${C.border}` }}><Icon name="grid" className="h-4 w-4" /></button>

      <Select icon="k8s" value={env} options={["production", "staging", "canary"]} onChange={setEnv} />
      <Select icon="chip" value={cluster} options={["us-east-1 · a100-pool", "us-west-2 · h100-pool", "eu-central-1 · l4-pool"]} onChange={setCluster} />

      <div className="relative hidden md:block">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: C.faint }}><Icon name="search" className="h-3.5 w-3.5" /></span>
        <input placeholder="Search GPUs, pods, alerts…" className="w-52 rounded-md border py-1.5 pl-8 pr-3 text-[11.5px] outline-none" style={{ borderColor: C.border, background: C.panel, color: C.text, fontFamily: MONO }} />
      </div>

      <Select icon="clock" value={timeRange} options={TIME_RANGES} onChange={setTimeRange} />

      {/* mode segmented */}
      <div className="flex rounded-md border p-0.5" style={{ borderColor: C.border, background: C.panel }}>
        {MODES.map((m) => (
          <button key={m.k} onClick={() => setMode(m.k)} className="rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors" style={{ fontFamily: MONO, color: mode === m.k ? "#fff" : C.muted, background: mode === m.k ? (m.k === "live" ? C.healthy : m.k === "replay" ? C.warning : C.accent) : "transparent" }}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        {mode === "live" && (
          <div className="hidden items-center gap-2 md:flex">
            <ConnChip ok={connected} label="Prometheus" />
            <ConnChip ok={connected} label="Gateway" />
          </div>
        )}
        <span className="hidden items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] sm:flex" style={{ borderColor: C.border, color: globalOk ? C.healthy : C.critical, fontFamily: MONO }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: globalOk ? C.healthy : C.critical }} />
          {globalOk ? "All systems operational" : "Degraded"}
        </span>
        <button className="relative grid h-8 w-8 place-items-center rounded-md" style={{ color: C.muted, border: `1px solid ${C.border}` }}>
          <Icon name="bell" className="h-4 w-4" />
          {alertCount > 0 && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full text-[9px] font-bold text-white" style={{ background: C.critical }}>{alertCount}</span>}
        </button>
        <span className="hidden text-[11px] tabular-nums sm:block" style={{ color: C.muted, fontFamily: MONO }}>{now}</span>
        <span className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: "linear-gradient(135deg,#1f6feb,#8957e5)", fontFamily: MONO }}>SR</span>
      </div>
    </header>
  );
}
