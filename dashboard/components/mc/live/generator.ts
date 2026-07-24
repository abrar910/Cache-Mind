// ── Synthetic Metrics Generator ───────────────────────────────────────────────
// Time-based, deterministic, smooth. There is NO Math.random() in the output path:
// all "randomness" is value-noise hashed from a time coordinate, so every metric
// evolves smoothly (trend + fluctuation + occasional spike) and any two pollers see
// the same value at the same instant. To go real later, replace these functions with
// Prometheus range queries — the shape the service consumes stays identical.

import type { Gpu, Health, Tier } from "../lib/types";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// hash → smooth value noise → fractal noise (deterministic, no RNG state)
function hash(n: number): number {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
const smoothstep = (t: number) => t * t * (3 - 2 * t);
function vnoise(x: number): number {
  const i = Math.floor(x), f = x - i;
  return hash(i) * (1 - smoothstep(f)) + hash(i + 1) * smoothstep(f);
}
function fnoise(x: number): number {
  return vnoise(x) * 0.6 + vnoise(x * 2.17) * 0.3 + vnoise(x * 4.93) * 0.1;
}

// occasional smooth spike — ~30% of period-buckets fire a gaussian bump
function spike(t: number, period: number, seed: number): number {
  const bucket = Math.floor(t / period);
  if (hash(bucket * 1.7 + seed) < 0.7) return 0;
  const center = (bucket + 0.3 + hash(bucket + seed) * 0.4) * period;
  const d = (t - center) / (period * 0.12);
  return Math.exp(-d * d);
}

export type MetricCfg = {
  base: number; amp: number; period: number; noise: number; speed: number;
  min: number; max: number; seed: number; spikeMag?: number; spikePeriod?: number;
};

/** A single metric value at time t (seconds): base + slow trend + fluctuation + spike. */
export function metric(t: number, c: MetricCfg): number {
  const trend = Math.sin((t / c.period + c.seed) * Math.PI * 2) * c.amp;
  const n = (fnoise(t / c.speed + c.seed * 10) - 0.5) * 2 * c.noise;
  const sp = c.spikeMag ? spike(t, c.spikePeriod ?? 41, c.seed) * c.spikeMag : 0;
  return clamp(c.base + trend + n + sp, c.min, c.max);
}

/** Trailing series: n points spaced `step` s apart, oldest→newest, ending at t. */
export function trail(t: number, n: number, step: number, fn: (tt: number) => number): { t: number; v: number }[] {
  return Array.from({ length: n }, (_, k) => ({ t: k, v: fn(t - (n - 1 - k) * step) }));
}

// ── cluster-level signals ────────────────────────────────────────────────────
export const rpsAt = (t: number) => metric(t, { base: 1180, amp: 280, period: 90, noise: 120, speed: 11, min: 640, max: 1740, seed: 0.31, spikeMag: 180, spikePeriod: 63 });
export const cacheHitAt = (t: number) => metric(t, { base: 86, amp: 2.4, period: 120, noise: 1.1, speed: 14, min: 80, max: 93, seed: 0.72 });
export const semHitAt = (t: number) => metric(t, { base: 33, amp: 2, period: 130, noise: 0.9, speed: 15, min: 26, max: 40, seed: 0.91 });

// ── GPU fleet ────────────────────────────────────────────────────────────────
export const FLEET: { id: string; node: string; tier: Tier; seed: number }[] = [
  { id: "GPU-01", node: "node-a", tier: "Economy", seed: 0.13 },
  { id: "GPU-02", node: "node-a", tier: "Economy", seed: 0.27 },
  { id: "GPU-03", node: "node-b", tier: "Economy", seed: 0.41 },
  { id: "GPU-04", node: "node-b", tier: "Standard", seed: 0.56 },
  { id: "GPU-05", node: "node-c", tier: "Standard", seed: 0.68 },
  { id: "GPU-06", node: "node-c", tier: "Standard", seed: 0.79 },
  { id: "GPU-07", node: "node-d", tier: "Premium", seed: 0.87 },
  { id: "GPU-08", node: "node-d", tier: "Premium", seed: 0.94 },
];

const MODEL: Record<Tier, string> = { Economy: "L4 · 7B", Standard: "A100 · 34B", Premium: "H100 · 120B" };
const COST_HR: Record<Tier, number> = { Economy: 1.1, Standard: 3.9, Premium: 11.4 };
const utilCfg = (d: (typeof FLEET)[number], i: number): MetricCfg => ({ base: 56 + i * 2, amp: 11, period: 55, noise: 7, speed: 6.5, min: 5, max: 99, seed: d.seed, spikeMag: 20, spikePeriod: 47 });

export const gpuUtilAt = (t: number, d: (typeof FLEET)[number], i: number) => metric(t, utilCfg(d, i));
export const gpuRiskAt = (t: number, d: (typeof FLEET)[number]) => clamp(0.05 + spike(t, 210, d.seed * 3.3) * 0.92 + (fnoise(t / 40 + d.seed) - 0.5) * 0.08, 0.02, 0.97);
export const gpuTempAt = (t: number, d: (typeof FLEET)[number], i: number) => clamp(52 + gpuUtilAt(t, d, i) * 0.16 + gpuRiskAt(t, d) * 26 + (fnoise(t / 9 + d.seed) - 0.5) * 4, 46, 93);

export function sampleGpu(t: number, d: (typeof FLEET)[number], i: number): Gpu {
  const util = gpuUtilAt(t, d, i);
  const risk = gpuRiskAt(t, d);
  const temp = gpuTempAt(t, d, i);
  const mem = metric(t, { base: 44 + i, amp: 8, period: 70, noise: 6, speed: 8, min: 22, max: 96, seed: d.seed + 1.1 });
  const powerCap = d.tier === "Premium" ? 700 : d.tier === "Standard" ? 400 : 300;
  const memTotal = d.tier === "Premium" ? 80 : d.tier === "Standard" ? 40 : 24;
  const power = clamp(powerCap * 0.34 + (util / 100) * powerCap * 0.52 + risk * 40, 120, powerCap);
  const fan = clamp(40 + temp * 0.5 + risk * 20, 30, 100);
  const ecc = risk > 0.4 ? Math.round(risk * 30 + fnoise(t / 5 + d.seed) * 4) : 0;
  const queue = Math.max(0, Math.round((util - 72) / 8 + (fnoise(t / 4 + d.seed) - 0.3) * 3));
  const status: Health = risk >= 0.8 ? "critical" : risk >= 0.55 ? "draining" : util > 82 ? "busy" : util < 12 ? "idle" : "healthy";
  return {
    id: d.id, node: d.node, tier: d.tier, model: MODEL[d.tier], status,
    utilPct: Math.round(util), memPct: Math.round(mem), memTotalGb: memTotal,
    tempC: Math.round(temp), powerW: Math.round(power), powerCapW: powerCap,
    fanPct: Math.round(fan), queue, activeJobs: clamp(Math.round(util / 14), 0, 8),
    eccErrors: ecc, xidCount: ecc > 20 ? 1 : 0, healthPct: Math.round((1 - risk) * 100),
    costPerHr: COST_HR[d.tier], spark: trail(t, 24, 2, (tt) => gpuUtilAt(tt, d, i)).map((p) => Math.round(p.v)),
  };
}

export const fleetUtilAt = (t: number) => FLEET.reduce((a, d, i) => a + gpuUtilAt(t, d, i), 0) / FLEET.length;
export const fleetTempAt = (t: number) => FLEET.reduce((a, d, i) => a + gpuTempAt(t, d, i), 0) / FLEET.length;
