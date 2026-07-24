"use client";

import { useEffect, useRef, useState } from "react";
import { liveAt, runBenchmark, type BenchConfig, type BenchResult, type LiveMetrics } from "./engine";
import { LoadTest } from "./LoadTest";
import { BeforeAfter, Config, Export, Hero, Impact, Summary } from "./sections";
import { Aurora, MONO, P } from "./theme";
import { Icon } from "../mc/ui/kit";

type Phase = "idle" | "running" | "done";
const RUN_MS = 6500;

export function PerfLab() {
  const [cfg, setCfg] = useState<BenchConfig>({ dataset: 1000, similarity: 60, pattern: "Mixed" });
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<BenchResult | null>(null);
  const [live, setLive] = useState<LiveMetrics | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const animate = (res: BenchResult) => {
    if (timer.current) clearInterval(timer.current);
    setPhase("running");
    setProgress(0);
    const start = Date.now();
    timer.current = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / RUN_MS);
      setProgress(p);
      setLive(liveAt(res, p));
      if (p >= 1) {
        if (timer.current) clearInterval(timer.current);
        setPhase("done");
      }
    }, 40);
  };

  const run = () => {
    const res = runBenchmark(cfg);
    setResult(res);
    animate(res);
    requestAnimationFrame(() => document.getElementById("loadtest")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const replay = () => { if (result) animate(result); };

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  return (
    <div style={{ minHeight: "100vh", color: P.text, fontFamily: "var(--font-sans, ui-sans-serif)" }}>
      <Aurora />
      <TopBar running={phase === "running"} />
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-4 lg:px-6">
        <div className="flex flex-col gap-12">
          <Hero onRun={run} onReplay={replay} canReplay={!!result} running={phase === "running"} />
          <Config cfg={cfg} setCfg={setCfg} onRun={run} running={phase === "running"} />
          <LoadTest phase={phase} progress={progress} live={live} result={result} />
          <BeforeAfter result={result} />
          <Impact result={result} />
          <Summary result={result} />
          <Export result={result} cfg={cfg} />
        </div>
      </main>
    </div>
  );
}

function TopBar({ running }: { running: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b backdrop-blur-xl" style={{ borderColor: P.border, background: "rgba(5,6,10,0.7)" }}>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3 lg:px-6">
        <a href="/site" className="flex items-center gap-2.5">
          <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: "linear-gradient(135deg,#22d3ee,#a78bfa)", boxShadow: "0 0 16px rgba(34,211,238,0.4)" }}>
            <span className="h-2.5 w-2.5 rounded-sm bg-[#04121a]" />
          </span>
          <div>
            <div className="text-[13px] font-semibold leading-none" style={{ color: "#fff" }}>CacheMind</div>
            <div className="mt-0.5 text-[9px] tracking-[0.18em]" style={{ color: P.faint, fontFamily: MONO }}>PERFORMANCE LAB</div>
          </div>
        </a>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[11px] sm:flex" style={{ color: running ? P.cyan : P.faint, fontFamily: MONO }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: running ? P.cyan : P.faint, boxShadow: running ? `0 0 8px ${P.cyan}` : "none" }} /> {running ? "benchmark running" : "Locust engine ready"}
          </span>
          <a href="/mission-control" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] backdrop-blur-md transition-colors hover:brightness-125" style={{ borderColor: P.borderHi, background: "rgba(255,255,255,0.04)", color: P.text, fontFamily: MONO }}>
            <Icon name="grid" className="h-3.5 w-3.5" /> Mission Control
          </a>
        </div>
      </div>
    </header>
  );
}
