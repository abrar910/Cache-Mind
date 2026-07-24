// Formatting + small numeric helpers shared across Mission Control.

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const irnd = (a: number, b: number) => Math.floor(rnd(a, b + 1));
export const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

export const round = (v: number, d = 0) => {
  const p = 10 ** d;
  return Math.round(v * p) / p;
};

export const num = (v: number) => v.toLocaleString("en-US");
export const pct = (v: number, d = 0) => `${round(v, d)}%`;

export function usd(v: number, opts?: { compact?: boolean }) {
  if (opts?.compact && Math.abs(v) >= 1000) {
    if (Math.abs(v) >= 1_000_000) return `$${round(v / 1_000_000, 2)}M`;
    return `$${round(v / 1000, 1)}k`;
  }
  if (Math.abs(v) < 10 && v !== 0) return `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
  return `$${Math.round(v).toLocaleString("en-US")}`;
}

export function ms(v: number) {
  return `${round(v, v < 10 ? 1 : 0)} ms`;
}

export function ago(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
}

// % change of a series: mean of the last `window` points vs the `window` before.
// Smoothed so a single noisy tick doesn't swing the badge. Returns a rounded %.
export function trendPct(series: { v: number }[], window = 8): number {
  if (!series || series.length < 2) return 0;
  const w = Math.min(window, Math.floor(series.length / 2));
  if (w < 1) return 0;
  const mean = (arr: { v: number }[]) => arr.reduce((s, p) => s + p.v, 0) / arr.length;
  const recent = mean(series.slice(-w));
  const prev = mean(series.slice(-w * 2, -w));
  if (prev === 0) return 0;
  // clamp: a smoothed KPI delta beyond ±99% is a transient/scale artifact, not signal
  return clamp(round(((recent - prev) / Math.abs(prev)) * 100, 0), -99, 99);
}

// deterministic pseudo-random (stable across SSR/CSR hydration)
export function seeded(i: number) {
  const x = Math.sin(i * 127.11) * 43758.5453;
  return x - Math.floor(x);
}

// build a smooth-ish initial series of length n around base with amplitude amp
export function seedSeries(n: number, base: number, amp: number, drift = 0): { t: number; v: number }[] {
  return Array.from({ length: n }, (_, i) => ({
    t: i,
    v: base + Math.sin(i * 0.5) * amp * 0.6 + (seeded(i) - 0.5) * amp + (i / n) * drift,
  }));
}
