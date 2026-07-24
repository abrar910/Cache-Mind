"use client";

import { motion } from "framer-motion";
import {
  DATASETS, PATTERNS, SIM_RATES, type BenchConfig, type BenchResult, type Dataset, type Pattern, type SimRate,
} from "./engine";
import { CountUp, Segmented } from "./ui";
import { DISPLAY, GhostButton, GlassCard, GradientText, MONO, P, PrimaryButton, SectionHead } from "./theme";
import { Icon, Meter, Ring } from "../mc/ui/kit";

const fade = (delay = 0) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] as const } });

/* ── 1 · HERO ─────────────────────────────────────────────────────────────── */
export function Hero({ onRun, onReplay, canReplay, running }: {
  onRun: () => void; onReplay: () => void; canReplay: boolean; running: boolean;
}) {
  return (
    <section className="grid items-center gap-10 py-6 lg:grid-cols-2">
      <motion.div {...fade()}>
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] backdrop-blur-md" style={{ borderColor: P.border, background: "rgba(255,255,255,0.03)", color: P.muted, fontFamily: MONO }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: P.cyan, boxShadow: `0 0 8px ${P.cyan}` }} /> AI Infrastructure Benchmark
        </div>
        <h1 className="text-[clamp(2.2rem,4.6vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.03em]" style={{ fontFamily: DISPLAY, color: "#fff" }}>
          <GradientText>Performance Lab</GradientText>
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed" style={{ color: P.muted }}>
          Run controlled benchmarks to measure how CacheMind reduces GPU cost, latency, and infrastructure waste.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <PrimaryButton onClick={onRun} disabled={running}>
            <Icon name="bolt" className="h-4 w-4" /> {running ? "Running…" : "Run Benchmark"}
          </PrimaryButton>
          <GhostButton onClick={onReplay} disabled={!canReplay || running}>
            <Icon name="restart" className="h-4 w-4" /> Replay Benchmark
          </GhostButton>
        </div>
      </motion.div>
      <motion.div {...fade(0.12)}><BenchmarkIllustration /></motion.div>
    </section>
  );
}

function BenchmarkIllustration() {
  return (
    <GlassCard glow>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex flex-col items-center gap-2">
          <Tag label="Traditional Gateway" tone={P.red} />
          <Node icon="flow" label="Gateway" tone={P.faint} />
          <Arrow />
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="flex h-8 w-8 items-center justify-center rounded-lg border" style={{ borderColor: `${P.red}55`, background: `${P.red}12`, color: P.red }}>
                <Icon name="chip" className="h-4 w-4" />
              </span>
            ))}
          </div>
          <span className="text-[9.5px]" style={{ color: P.faint, fontFamily: MONO }}>every request → GPU</span>
        </div>
        <div className="flex flex-col items-center gap-1 px-1">
          <span className="text-[11px] font-bold" style={{ color: P.faint, fontFamily: MONO }}>VS</span>
          <span className="h-16 w-px" style={{ background: "linear-gradient(#22d3ee55, #a78bfa55)" }} />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <Tag label="CacheMind" tone={P.cyan} />
          <Node icon="bolt" label="Exact Cache" tone={P.green} sm />
          <Arrow sm />
          <Node icon="vector" label="Semantic Cache" tone={P.violet} sm />
          <Arrow sm />
          <Node icon="route" label="Router" tone={P.cyan} sm />
          <Arrow sm />
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border" style={{ borderColor: `${P.green}55`, background: `${P.green}12`, color: P.green }}>
            <Icon name="chip" className="h-4 w-4" />
          </span>
          <span className="text-[9.5px]" style={{ color: P.faint, fontFamily: MONO }}>most requests → cache</span>
        </div>
      </div>
    </GlassCard>
  );
}
const Tag = ({ label, tone }: { label: string; tone: string }) => (
  <span className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold" style={{ color: tone, borderColor: `${tone}44`, background: `${tone}12`, fontFamily: MONO }}>{label}</span>
);
const Node = ({ icon, label, tone, sm }: { icon: string; label: string; tone: string; sm?: boolean }) => (
  <div className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5" style={{ borderColor: P.border, background: "rgba(255,255,255,0.04)" }}>
    <span style={{ color: tone }}><Icon name={icon} className={sm ? "h-3.5 w-3.5" : "h-4 w-4"} /></span>
    <span className="text-[11px]" style={{ color: P.text, fontFamily: MONO }}>{label}</span>
  </div>
);
const Arrow = ({ sm }: { sm?: boolean }) => <span className={sm ? "h-2" : "h-3"} style={{ width: 1, background: P.border }} />;

/* ── 2 · CONFIGURATION ────────────────────────────────────────────────────── */
export function Config({ cfg, setCfg, onRun, running }: {
  cfg: BenchConfig; setCfg: (c: BenchConfig) => void; onRun: () => void; running: boolean;
}) {
  return (
    <section id="config">
      <SectionHead eyebrow="Configuration" title="Configure the benchmark" sub="Pick a workload profile — every run is a reproducible, controlled simulation." />
      <GlassCard>
        <div className="grid gap-6 md:grid-cols-3">
          <Segmented label="Dataset" options={DATASETS} value={cfg.dataset} onChange={(v) => setCfg({ ...cfg, dataset: v as Dataset })} render={(v) => `${v} req`} />
          <Segmented label="Similarity Rate" options={SIM_RATES} value={cfg.similarity} onChange={(v) => setCfg({ ...cfg, similarity: v as SimRate })} render={(v) => `${v}%`} />
          <Segmented label="Traffic Pattern" options={PATTERNS.map((p) => p.k)} value={cfg.pattern} onChange={(v) => setCfg({ ...cfg, pattern: v as Pattern })} />
        </div>
        <div className="mt-6 border-t pt-5" style={{ borderColor: P.border }}>
          <PrimaryButton onClick={onRun} disabled={running} full>
            <Icon name="bolt" className="h-4 w-4" /> {running ? "Running Benchmark…" : "Run Benchmark"}
          </PrimaryButton>
        </div>
      </GlassCard>
    </section>
  );
}

/* ── 4 · BEFORE vs AFTER ──────────────────────────────────────────────────── */
export function BeforeAfter({ result }: { result: BenchResult | null }) {
  return (
    <section id="compare">
      <SectionHead eyebrow="Before vs After" title="Traditional Gateway vs CacheMind" />
      {!result ? <EmptyState /> : (
        <div className="grid gap-4 md:grid-cols-2">
          <ComparePanel title="Traditional Gateway" tone={P.red} result={result} which="trad" />
          <ComparePanel title="CacheMind" tone={P.cyan} result={result} which="cm" />
        </div>
      )}
    </section>
  );
}
function ComparePanel({ title, tone, result, which }: { title: string; tone: string; result: BenchResult; which: "trad" | "cm" }) {
  return (
    <GlassCard title={title} glow={which === "cm"} right={<span className="h-2 w-2 rounded-full" style={{ background: tone, boxShadow: `0 0 8px ${tone}` }} />}>
      <div className="flex flex-col gap-0.5">
        {result.compare.map((m) => {
          const v = which === "trad" ? m.trad : m.cm;
          const improved = which === "cm" && (m.better === "lower" ? m.cm < m.trad : m.cm > m.trad);
          const dec = m.unit === "$" || m.unit === "kWh" ? 1 : 0;
          const bar = m.better === "higher" ? v : which === "cm" ? (m.trad > 0 ? (m.cm / m.trad) * 100 : 0) : 100;
          return (
            <div key={m.key} className="py-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[12px]" style={{ color: P.muted, fontFamily: MONO }}>
                  <Icon name={m.icon} className="h-3.5 w-3.5" />{m.label}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[14px] font-semibold tabular-nums" style={{ color: which === "cm" ? tone : P.text, fontFamily: MONO }}>
                    {m.unit === "$" ? "$" : ""}<CountUp value={v} decimals={dec} suffix={m.unit === "$" ? "" : m.unit === "%" ? "%" : m.unit ? ` ${m.unit}` : ""} />
                  </span>
                  {improved && <span style={{ color: P.green }}><Icon name="check" className="h-3.5 w-3.5" /></span>}
                </span>
              </div>
              <div className="mt-1.5"><Meter value={Math.max(2, Math.min(100, bar))} tone={which === "cm" ? tone : P.faint} height={4} /></div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}

/* ── 5 · INFRASTRUCTURE IMPACT ────────────────────────────────────────────── */
export function Impact({ result }: { result: BenchResult | null }) {
  return (
    <section id="impact">
      <SectionHead eyebrow="Infrastructure Impact" title="What CacheMind saved" />
      {!result ? <EmptyState /> : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <ImpactCard icon="chip" tone={P.cyan} value={result.gpuAvoided} label="GPU Calls Saved" desc="Requests that never touched a GPU" />
          <ImpactCard icon="coin" tone={P.green} value={result.costSaved} decimals={2} prefix="$" label="Estimated Cost Saved" desc="Per benchmark window" />
          <ImpactCard icon="gauge" tone={P.amber} value={result.latencyReductionPct} suffix="%" label="Latency Reduction" desc="Average response time" />
          <ImpactCard icon="bolt" tone={P.violet} value={result.powerSavedKwh} decimals={2} suffix=" kWh" label="Estimated Power Saved" desc="GPU energy avoided" />
          <ImpactCard icon="leaf" tone={P.green} value={result.co2SavedKg} decimals={2} suffix=" kg" label="Estimated CO₂ Reduction" desc="At grid average" />
          <ImpactCard icon="vector" tone={P.cyan} value={result.cacheHitRate * 100} decimals={1} suffix="%" label="Cache Hit Ratio" desc="Exact + semantic" />
        </div>
      )}
    </section>
  );
}
function ImpactCard({ icon, tone, value, label, desc, decimals = 0, prefix = "", suffix = "" }: {
  icon: string; tone: string; value: number; label: string; desc: string; decimals?: number; prefix?: string; suffix?: string;
}) {
  return (
    <motion.div {...fade()} className="rounded-2xl border p-4" style={{ borderColor: P.border, background: P.glass, backdropFilter: "blur(14px)" }}>
      <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: `${tone}1c`, color: tone, boxShadow: `0 0 20px ${tone}22 inset` }}><Icon name={icon} className="h-5 w-5" /></span>
      <div className="mt-3.5 text-[26px] font-semibold tabular-nums" style={{ color: "#fff", fontFamily: DISPLAY }}>
        <CountUp value={value} decimals={decimals} prefix={prefix} suffix={suffix} />
      </div>
      <div className="mt-0.5 text-[12.5px] font-medium" style={{ color: P.text }}>{label}</div>
      <div className="text-[11px]" style={{ color: P.faint }}>{desc}</div>
    </motion.div>
  );
}

/* ── 6 · AI SUMMARY ───────────────────────────────────────────────────────── */
export function Summary({ result }: { result: BenchResult | null }) {
  if (!result) return null;
  return (
    <section id="summary">
      <SectionHead eyebrow="Analysis" title="AI Performance Analysis" />
      <div className="relative overflow-hidden rounded-2xl border p-6" style={{ borderColor: P.border, background: "linear-gradient(160deg, rgba(34,211,238,0.08), rgba(167,139,250,0.05) 60%, transparent)", backdropFilter: "blur(14px)" }}>
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full opacity-40 blur-[80px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.4), transparent 60%)" }} />
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold" style={{ color: "#fff", fontFamily: DISPLAY }}>
              <span style={{ color: P.cyan }}><Icon name="spark" className="h-4 w-4" /></span> Benchmark completed successfully.
            </div>
            <ul className="flex flex-col gap-2">
              {result.summary.map((s, i) => (
                <li key={i} className="flex items-start gap-2.5 text-[13px]" style={{ color: P.muted }}>
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ background: P.cyan }} />{s}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col items-center gap-1.5 border-t pt-5 md:border-l md:border-t-0 md:pl-7 md:pt-0" style={{ borderColor: P.border }}>
            <Ring value={result.efficiencyScore} size={116} tone={result.efficiencyScore > 80 ? P.green : P.amber} label={`${result.efficiencyScore}%`} />
            <span className="text-[11px] uppercase tracking-[0.12em]" style={{ color: P.faint, fontFamily: MONO }}>Overall Efficiency</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 7 · EXPORT ───────────────────────────────────────────────────────────── */
export function Export({ result, cfg }: { result: BenchResult | null; cfg: BenchConfig }) {
  if (!result) return null;
  const download = (fmt: "json" | "csv") => {
    let blob: Blob, name: string;
    if (fmt === "json") {
      blob = new Blob([JSON.stringify({ config: cfg, result }, null, 2)], { type: "application/json" });
      name = "cachemind-benchmark.json";
    } else {
      const rows = [["metric", "traditional", "cachemind", "unit"], ...result.compare.map((m) => [m.label, String(m.trad), String(m.cm), m.unit])];
      blob = new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" });
      name = "cachemind-benchmark.csv";
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section id="export">
      <SectionHead eyebrow="Export" title="Export results" />
      <GlassCard>
        <div className="flex flex-wrap items-center gap-3">
          <ExportBtn icon="file" label="PDF" onClick={() => window.print()} />
          <ExportBtn icon="file" label="CSV" onClick={() => download("csv")} />
          <ExportBtn icon="file" label="JSON" onClick={() => download("json")} />
          <div className="ml-auto"><PrimaryButton onClick={() => download("json")}><Icon name="download" className="h-4 w-4" /> Download Benchmark Report</PrimaryButton></div>
        </div>
      </GlassCard>
    </section>
  );
}
function ExportBtn({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-[12.5px] font-medium transition-colors hover:brightness-125"
      style={{ borderColor: P.border, background: "rgba(255,255,255,0.03)", color: P.text, fontFamily: MONO }}>
      <Icon name={icon} className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

/* shared */
function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed py-12 text-center text-[12px]" style={{ borderColor: P.border, color: P.faint, fontFamily: MONO }}>
      Run a benchmark to generate results
    </div>
  );
}
