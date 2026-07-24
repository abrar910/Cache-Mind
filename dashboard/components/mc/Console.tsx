"use client";

import { useEffect, useState } from "react";
import { MCProvider, useMC } from "./lib/provider";
import { MODULES, type ModuleKey } from "./lib/types";
import { Sidebar } from "./shell/Sidebar";
import { TopBar } from "./shell/TopBar";
import { REGISTRY } from "./modules/registry";
import { C, Icon, MONO } from "./ui/kit";

export function Console() {
  return (
    <MCProvider>
      <Inner />
    </MCProvider>
  );
}

function Inner() {
  const [active, setActive] = useState<ModuleKey>("overview");
  const [open, setOpen] = useState(false);
  // the simulation uses Math.random(), so its values differ server↔client.
  // Render module content only after mount to avoid a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // read deep-link on mount + respond to browser back/forward
  useEffect(() => {
    const sync = () => {
      const h = window.location.hash.slice(1);
      if (MODULES.some((m) => m.k === h)) setActive(h as ModuleKey);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const select = (k: ModuleKey) => {
    setActive(k);
    setOpen(false);
    if (window.location.hash.slice(1) !== k) history.replaceState(null, "", `#${k}`);
  };

  const meta = MODULES.find((m) => m.k === active)!;
  const Mod = REGISTRY[active];

  return (
    <div style={{ background: C.bg, color: C.text, minHeight: "100vh", fontFamily: "var(--font-sans, ui-sans-serif)" }}>
      <div className="flex">
        <Sidebar active={active} onSelect={select} open={open} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar onMenu={() => setOpen((o) => !o)} />
          <ReplayBar />
          <main className="min-w-0 flex-1 p-4 lg:p-5">
            <PageHeader title={meta.label} />
            {mounted ? <Mod /> : <BootSkeleton />}
          </main>
        </div>
      </div>
    </div>
  );
}

function BootSkeleton() {
  return (
    <div className="flex flex-col gap-3.5" aria-hidden>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-lg border px-3.5 py-3" style={{ borderColor: C.border, background: C.panel }}>
            <div className="h-2.5 w-20 rounded" style={{ background: "rgba(148,163,184,0.12)" }} />
            <div className="mt-3 h-5 w-16 rounded" style={{ background: "rgba(148,163,184,0.16)" }} />
          </div>
        ))}
      </div>
      <div className="grid gap-3.5 lg:grid-cols-3">
        <div className="rounded-lg border lg:col-span-2" style={{ borderColor: C.border, background: C.panel, height: 220 }} />
        <div className="rounded-lg border" style={{ borderColor: C.border, background: C.panel, height: 220 }} />
      </div>
    </div>
  );
}

function PageHeader({ title }: { title: string }) {
  const { mode, connected, data, cluster } = useMC();
  const sub = mode === "live"
    ? (connected ? "live · polling /api/live every 2s · Prometheus + DCGM" : "connecting to telemetry…")
    : mode === "replay" ? "replaying recorded benchmark session"
    : "demo · simulated production cluster";
  const corner = mode === "live" ? "refresh 2s" : mode === "replay" ? "replay" : `tick #${data.t}`;
  return (
    <div className="mb-3.5 flex items-end justify-between">
      <div>
        <h1 className="text-[18px] font-semibold" style={{ color: C.text }}>{title}</h1>
        <p className="text-[11.5px]" style={{ color: C.faint, fontFamily: MONO }}>{sub} · {cluster}</p>
      </div>
      <div className="hidden items-center gap-1.5 text-right text-[10.5px] sm:flex" style={{ color: C.faint, fontFamily: MONO }}>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: mode === "live" ? C.healthy : C.faint }} />
        {corner}
      </div>
    </div>
  );
}

function ReplayBar() {
  const { mode, replay, frames } = useMC();
  if (mode !== "replay") return null;
  const idx = Math.round(replay.progress * (frames - 1));
  return (
    <div className="flex items-center gap-3 border-b px-4 py-2" style={{ borderColor: C.border, background: "rgba(210,153,34,0.06)" }}>
      <button onClick={() => replay.set({ playing: !replay.playing })} className="grid h-8 w-8 place-items-center rounded-md" style={{ color: C.text, border: `1px solid ${C.border}` }}>
        <Icon name={replay.playing ? "pause" : "play"} className="h-4 w-4" />
      </button>
      <button onClick={() => replay.set({ progress: 0, playing: true })} className="grid h-8 w-8 place-items-center rounded-md" style={{ color: C.muted, border: `1px solid ${C.border}` }}>
        <Icon name="restart" className="h-4 w-4" />
      </button>
      <input type="range" min={0} max={1000} value={Math.round(replay.progress * 1000)} onChange={(e) => replay.set({ playing: false, progress: +e.target.value / 1000 })} className="h-1 flex-1 cursor-pointer" style={{ accentColor: C.warning }} />
      <span className="w-16 text-right text-[11px] tabular-nums" style={{ color: C.muted, fontFamily: MONO }}>{idx}/{frames}</span>
      <div className="flex gap-1">
        {[1, 2, 4].map((s) => (
          <button key={s} onClick={() => replay.set({ speed: s })} className="rounded px-2 py-1 text-[11px]" style={{ fontFamily: MONO, color: replay.speed === s ? C.warning : C.faint, background: replay.speed === s ? "rgba(210,153,34,0.15)" : "transparent" }}>{s}×</button>
        ))}
      </div>
    </div>
  );
}
