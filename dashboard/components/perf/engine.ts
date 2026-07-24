// ── Performance Lab · benchmark engine (pure, UI-agnostic) ─────────────────────
// Turns a benchmark configuration into a measured-style result. Every number is a
// controlled simulation of a Locust-style load test — labelled "Estimated" in the UI,
// never a live real-world claim. No Math.random: results are deterministic per config.

export type Dataset = 600 | 1000 | 5000;
export type SimRate = 20 | 40 | 60 | 80;
export type Pattern = "Mixed" | "Reasoning" | "Coding" | "Chat";

export interface BenchConfig {
  dataset: Dataset;
  similarity: SimRate;
  pattern: Pattern;
}

export const DATASETS: Dataset[] = [600, 1000, 5000];
export const SIM_RATES: SimRate[] = [20, 40, 60, 80];
export const PATTERNS: { k: Pattern; label: string; desc: string; icon: string }[] = [
  { k: "Mixed", label: "Mixed", desc: "Blended production traffic", icon: "layers" },
  { k: "Reasoning", label: "Reasoning", desc: "Long, low-repeat prompts", icon: "shield" },
  { k: "Coding", label: "Coding", desc: "Diverse code generation", icon: "cpu" },
  { k: "Chat", label: "Chat", desc: "Repetitive conversational", icon: "flow" },
];

const PATTERN_CFG: Record<Pattern, { exactBase: number; semFactor: number; promptLen: number }> = {
  Mixed: { exactBase: 0.24, semFactor: 1.0, promptLen: 240 },
  Reasoning: { exactBase: 0.12, semFactor: 0.75, promptLen: 520 },
  Coding: { exactBase: 0.16, semFactor: 0.85, promptLen: 420 },
  Chat: { exactBase: 0.34, semFactor: 1.2, promptLen: 150 },
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const r1 = (v: number) => Math.round(v * 10) / 10;

export const PHASES = [
  "Preparing requests",
  "Generating virtual users",
  "Sending requests",
  "Checking exact cache",
  "Checking semantic cache",
  "Routing requests",
  "Collecting metrics",
  "Benchmark complete",
] as const;

export interface CompareMetric {
  key: string;
  label: string;
  unit: string;
  icon: string;
  trad: number;
  cm: number;
  better: "lower" | "higher";
  improvePct: number;
}

export interface BenchResult {
  requests: number;
  exactHits: number;
  semanticHits: number;
  gpuCalls: number;
  gpuAvoided: number;
  exactRate: number;
  semRate: number;
  cacheHitRate: number;   // 0..1
  gpuRate: number;
  latWithout: number;
  latWith: number;
  latencyReductionPct: number;
  costWithout: number;
  costWith: number;
  costSaved: number;
  costReductionPct: number;
  gpuUtilWithout: number;
  gpuUtilWith: number;
  powerWithoutKwh: number;
  powerWithKwh: number;
  powerSavedKwh: number;
  co2SavedKg: number;
  throughputTrad: number;
  throughputCm: number;
  efficiencyScore: number;
  targetUsers: number;
  targetRps: number;
  compare: CompareMetric[];
  summary: string[];
}

const COST_PER_GPU_REQ = 0.012; // ~avg premium LLM inference cost per request ($)
const WH_PER_GPU_REQ = 0.6;     // ~energy per GPU inference (Wh)
const CO2_KG_PER_KWH = 0.4;     // grid average

export function runBenchmark(cfg: BenchConfig): BenchResult {
  const p = PATTERN_CFG[cfg.pattern];
  const sim = cfg.similarity / 100;

  // larger datasets warm the cache more; higher similarity lifts semantic hits
  const exact = clamp(p.exactBase * (0.85 + Math.log10(cfg.dataset / 600 + 1) * 0.35), 0.05, 0.5);
  let sem = clamp((sim - 0.12) * 0.62 * p.semFactor, 0.02, 0.55);
  let ex = exact;
  if (ex + sem > 0.92) { const s = 0.92 / (ex + sem); ex *= s; sem *= s; }
  const cacheHit = ex + sem;
  const gpu = clamp(1 - cacheHit, 0.08, 0.95);

  const requests = cfg.dataset;
  const exactHits = Math.round(requests * ex);
  const semanticHits = Math.round(requests * sem);
  const gpuCalls = requests - exactHits - semanticHits;
  const gpuAvoided = exactHits + semanticHits;

  const gpuLatency = 55 + p.promptLen * 0.09;
  const cacheLatency = 7 + p.promptLen * 0.008;
  const latWithout = gpuLatency;
  const latWith = ex * cacheLatency + sem * cacheLatency * 1.7 + gpu * gpuLatency;
  const latencyReductionPct = clamp((1 - latWith / latWithout) * 100, 0, 92);

  const costWithout = requests * COST_PER_GPU_REQ;
  const costWith = gpuCalls * COST_PER_GPU_REQ;
  const costSaved = gpuAvoided * COST_PER_GPU_REQ;
  const costReductionPct = clamp(cacheHit * 100, 0, 93);

  const gpuUtilWithout = Math.round(clamp(78 + cfg.dataset / 2000, 70, 94));
  const gpuUtilWith = Math.round(clamp(gpuUtilWithout * (0.35 + gpu * 0.6), 22, 90));

  const kwhPerReq = WH_PER_GPU_REQ / 1000;
  const powerWithoutKwh = requests * kwhPerReq;
  const powerWithKwh = gpuCalls * kwhPerReq;
  const powerSavedKwh = gpuAvoided * kwhPerReq;
  const co2SavedKg = powerSavedKwh * CO2_KG_PER_KWH;

  const throughputTrad = Math.round(200 + cfg.dataset * 0.05);
  const throughputCm = Math.round(throughputTrad * (1 + cacheHit * 0.9));
  const efficiencyScore = Math.round(clamp(52 + cacheHit * 55 - gpu * 12, 40, 98));

  const compare: CompareMetric[] = [
    mk("gpu", "GPU Calls", "", "chip", requests, gpuCalls, "lower"),
    mk("lat", "Latency", "ms", "gauge", r1(latWithout), r1(latWith), "lower"),
    mk("cache", "Cache Hit", "%", "vector", 0, Math.round(cacheHit * 100), "higher"),
    mk("util", "GPU Utilization", "%", "activity", gpuUtilWithout, gpuUtilWith, "lower"),
    mk("cost", "Estimated Cost", "$", "coin", r1(costWithout), r1(costWith), "lower"),
    mk("power", "Power Usage", "kWh", "bolt", r1(powerWithoutKwh), r1(powerWithKwh), "lower"),
  ];

  const summary = [
    `${Math.round(cacheHit * 100)}% of requests were served directly from cache.`,
    `GPU workload reduced by ${gpuAvoided.toLocaleString()} inference calls (${Math.round(cacheHit * 100)}%).`,
    `Economy tier handled most low-cost requests; router accuracy ~${Math.round(clamp(90 + sim * 6, 88, 96))}%.`,
    `Average latency decreased by ${Math.round(latencyReductionPct)}% (${r1(latWithout)}ms → ${r1(latWith)}ms).`,
    `Estimated infrastructure cost reduced by ${Math.round(costReductionPct)}%.`,
    efficiencyScore > 80 ? "System is operating efficiently." : "System is operating within expected bounds.",
  ];

  return {
    requests, exactHits, semanticHits, gpuCalls, gpuAvoided, exactRate: ex, semRate: sem,
    cacheHitRate: cacheHit, gpuRate: gpu, latWithout, latWith, latencyReductionPct,
    costWithout, costWith, costSaved, costReductionPct, gpuUtilWithout, gpuUtilWith,
    powerWithoutKwh, powerWithKwh, powerSavedKwh, co2SavedKg, throughputTrad, throughputCm,
    efficiencyScore, targetUsers: Math.round(cfg.dataset * 0.6), targetRps: throughputCm,
    compare, summary,
  };
}

function mk(key: string, label: string, unit: string, icon: string, trad: number, cm: number, better: "lower" | "higher"): CompareMetric {
  const improvePct = better === "lower"
    ? (trad > 0 ? Math.round((1 - cm / trad) * 100) : 0)
    : Math.round(cm - trad);
  return { key, label, unit, icon, trad, cm, better, improvePct };
}

// smooth reveal easing for the live run
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 2.4);

export interface LiveMetrics {
  activeUsers: number;
  rps: number;
  avgLatency: number;
  cacheHit: number;   // %
  gpuRps: number;
}

/** Live metrics at run progress p (0..1), interpolated toward the final result. */
export function liveAt(res: BenchResult, p: number): LiveMetrics {
  const e = easeOut(p);
  const ramp = Math.min(1, p * 1.5);
  const cacheHit = res.cacheHitRate * 100 * e;
  const rps = Math.round(res.targetRps * Math.min(1, p * 1.8));
  return {
    activeUsers: Math.round(res.targetUsers * ramp),
    rps,
    avgLatency: res.latWithout + (res.latWith - res.latWithout) * e,
    cacheHit,
    gpuRps: Math.round(rps * (1 - cacheHit / 100)),
  };
}
