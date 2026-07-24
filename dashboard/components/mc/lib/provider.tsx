"use client";

// MCProvider — the single source of truth for Mission Control. Owns mode
// (Demo/Live/Replay), global filters, and the current MissionData snapshot.
// Every module reads from useMC(); no module fetches or simulates on its own.

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createDemoEngine } from "./demo";
import type { MissionData, Mode } from "./types";

// Live telemetry endpoint — polled like a real Prometheus/metrics API.
async function fetchLive(): Promise<MissionData | null> {
  try {
    const r = await fetch("/api/live", { cache: "no-store" });
    if (!r.ok) return null;
    return (await r.json()) as MissionData;
  } catch {
    return null;
  }
}

type Replay = { progress: number; playing: boolean; speed: number };

interface MCContext {
  mode: Mode;
  setMode: (m: Mode) => void;
  data: MissionData;
  env: string;
  setEnv: (e: string) => void;
  cluster: string;
  setCluster: (c: string) => void;
  timeRange: string;
  setTimeRange: (t: string) => void;
  connected: boolean; // live backend reachable
  replay: Replay & { set: (p: Partial<Replay>) => void };
  frames: number;
}

const Ctx = createContext<MCContext | null>(null);
export const useMC = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMC must be used inside MCProvider");
  return c;
};

const REPLAY_FRAMES = 240;

function buildReplayTrace(): MissionData[] {
  const eng = createDemoEngine();
  const frames: MissionData[] = [];
  for (let i = 0; i < REPLAY_FRAMES; i++) frames.push({ ...eng.step(), source: "replay" });
  return frames;
}

export function MCProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<Mode>("demo");
  const [env, setEnv] = useState("production");
  const [cluster, setCluster] = useState("us-east-1 · a100-pool");
  const [timeRange, setTimeRange] = useState("Last 15m");
  const [connected, setConnected] = useState(false);
  const [replay, setReplay] = useState<Replay>({ progress: 0, playing: false, speed: 1 });

  const engineRef = useRef<ReturnType<typeof createDemoEngine> | null>(null);
  const replayTrace = useRef<MissionData[] | null>(null);
  if (!engineRef.current) engineRef.current = createDemoEngine();

  const [data, setData] = useState<MissionData>(() => engineRef.current!.step());

  // DEMO — advance the simulation every 1.5s
  useEffect(() => {
    if (mode !== "demo") return;
    const id = setInterval(() => setData(engineRef.current!.step()), 1500);
    return () => clearInterval(id);
  }, [mode]);

  // LIVE — poll the real gateway; stay on last-good frame if it drops
  useEffect(() => {
    if (mode !== "live") return;
    setData((d) => ({ ...d, loading: true }));
    let alive = true;
    const tick = async () => {
      const d = await fetchLive();
      if (!alive) return;
      if (d) { setData(d); setConnected(true); }
      else setConnected(false);
    };
    tick();
    const id = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(id); };
  }, [mode]);

  // REPLAY — build a fixed trace once, scrub through it
  useEffect(() => {
    if (mode !== "replay") return;
    if (!replayTrace.current) replayTrace.current = buildReplayTrace();
    setReplay({ progress: 0, playing: true, speed: 1 });
  }, [mode]);

  useEffect(() => {
    if (mode !== "replay" || !replay.playing) return;
    const id = setInterval(() => {
      setReplay((r) => {
        const np = r.progress + 0.004 * r.speed;
        if (np >= 1) return { ...r, progress: 1, playing: false };
        return { ...r, progress: np };
      });
    }, 90);
    return () => clearInterval(id);
  }, [mode, replay.playing, replay.speed]);

  useEffect(() => {
    if (mode !== "replay" || !replayTrace.current) return;
    const idx = Math.min(REPLAY_FRAMES - 1, Math.floor(replay.progress * (REPLAY_FRAMES - 1)));
    setData(replayTrace.current[idx]);
  }, [mode, replay.progress]);

  const value = useMemo<MCContext>(
    () => ({
      mode, setMode, data, env, setEnv, cluster, setCluster, timeRange, setTimeRange, connected,
      replay: { ...replay, set: (p) => setReplay((r) => ({ ...r, ...p })) }, frames: REPLAY_FRAMES,
    }),
    [mode, data, env, cluster, timeRange, connected, replay],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
