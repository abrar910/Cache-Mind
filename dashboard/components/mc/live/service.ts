// ── Metrics Service Layer ─────────────────────────────────────────────────────
// Assembles one MissionData snapshot at time t from the synthetic generator.
// This is the single seam between "where metrics come from" and "what the UI renders":
// swapping the generator calls for Prometheus queries here leaves every component untouched.

import type { Alert, Insight, K8sPod, MissionData, NetLink, Prediction, ReqEvent, Tier } from "../lib/types";
import { FLEET, cacheHitAt, fleetTempAt, fleetUtilAt, gpuUtilAt, metric, rpsAt, sampleGpu, semHitAt, trail } from "./generator";

const round = (v: number, d = 0) => { const p = 10 ** d; return Math.round(v * p) / p; };
const hash = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };

const QUERIES = [
  "How do I reset my password?", "Summarize this contract", "What is a transformer model?",
  "Translate to French", "Explain quantum entanglement", "Write a SQL join",
];

// latency percentiles as functions of cluster load
const p50At = (t: number) => round(11 + (fleetUtilAt(t) / 100) * 8 + metric(t, { base: 0, amp: 2, period: 40, noise: 1.5, speed: 5, min: -3, max: 5, seed: 0.2 }), 0);
const p95At = (t: number) => round(34 + (fleetUtilAt(t) / 100) * 26 + metric(t, { base: 0, amp: 6, period: 50, noise: 4, speed: 6, min: -8, max: 12, seed: 0.5 }), 0);
const p99At = (t: number) => round(70 + (fleetUtilAt(t) / 100) * 48 + metric(t, { base: 0, amp: 12, period: 55, noise: 8, speed: 7, min: -14, max: 22, seed: 0.8 }), 0);
// $ saved per second (illustrative) — traffic that skipped the premium baseline
const savedRateAt = (t: number) => round((rpsAt(t) * (cacheHitAt(t) / 100)) * 0.42, 1);

export function buildLiveSnapshot(t: number): MissionData {
  const rps = Math.round(rpsAt(t));
  const cacheHit = round(cacheHitAt(t), 1);
  const semHit = round(semHitAt(t), 1);
  const exactHit = round(cacheHit - semHit, 1);
  const gpus = FLEET.map((d, i) => sampleGpu(t, d, i));
  const avgUtil = Math.round(fleetUtilAt(t));
  const avgTemp = Math.round(fleetTempAt(t));
  const avgMem = Math.round(gpus.reduce((a, g) => a + g.memPct, 0) / gpus.length);
  const totPower = Math.round(gpus.reduce((a, g) => a + g.powerW, 0));
  const healthy = gpus.filter((g) => g.status !== "critical" && g.status !== "offline").length;
  const queueDepth = gpus.reduce((a, g) => a + g.queue, 0);

  // cumulative-ish money figures scaled off the elapsed day fraction (stable across polls)
  const daySec = (t % 86400);
  const savedToday = Math.round(daySec * 0.62 + savedRateAt(t) * 40);
  const savedTotal = 48_000 + savedToday;

  // rolling series (60 pts @ 2s) sampled straight from the generator
  const series = {
    rps: trail(t, 60, 2, (tt) => Math.round(rpsAt(tt))),
    cacheHit: trail(t, 60, 2, (tt) => round(cacheHitAt(tt), 1)),
    semanticHit: trail(t, 60, 2, (tt) => round(semHitAt(tt), 1)),
    gpuUtil: trail(t, 60, 2, (tt) => Math.round(fleetUtilAt(tt))),
    cost: trail(t, 60, 2, (tt) => savedRateAt(tt)),
    latency: trail(t, 60, 2, (tt) => p95At(tt)),
  };

  const latency = Array.from({ length: 60 }, (_, k) => { const tt = t - (59 - k) * 2; return { t: k, p50: p50At(tt), p95: p95At(tt), p99: p99At(tt) }; });

  // rolling request feed — deterministic from time buckets
  const feed: ReqEvent[] = Array.from({ length: 20 }, (_, k) => {
    const tt = t - k * 0.35;
    const bucket = Math.floor(tt * 3);
    const r = hash(bucket * 2.3);
    const ch = cacheHitAt(tt) / 100, eh = (cacheHitAt(tt) - semHitAt(tt)) / 100;
    const path = r < eh ? "exact" : r < ch ? "semantic" : "gpu";
    const isGpu = path === "gpu";
    const tier: Tier = isGpu ? (["Economy", "Standard", "Premium"] as Tier[])[Math.floor(hash(bucket + 5) * 3)] : "Economy";
    const gpu = isGpu ? gpus.filter((g) => g.tier === tier)[0]?.id ?? "—" : "—";
    return {
      id: bucket, path, tier: isGpu ? tier : "—",
      latencyMs: isGpu ? round(48 + hash(bucket + 1) * 80, 0) : round(0.4 + hash(bucket + 2) * 12, 1),
      costUsd: isGpu ? round(0.004 + hash(bucket + 3) * 0.05, 4) : 0,
      similarity: path === "semantic" ? round(0.85 + hash(bucket + 4) * 0.13, 2) : undefined,
      gpu, reason: path === "exact" ? "byte-identical match" : path === "semantic" ? "similarity ≥ 0.85" : `${tier} · cheapest capable tier`,
    };
  });

  const predictions: Prediction[] = gpus.map((g) => {
    const risk = 100 - g.healthPct;
    return {
      gpu: g.id, risk, rulHours: Math.round(Math.max(4, 720 - risk * 8)), confidence: Math.min(97, 72 + Math.round(risk / 3)),
      drivers: risk > 55 ? ["Rising ECC errors", "Temperature trend ↑", "Power draw variance"] : risk > 25 ? ["Elevated memory pressure"] : ["Nominal"],
      recommendation: risk > 55 ? "Drain workloads" : risk > 25 ? "Rebalance load" : "Monitor",
      status: (risk > 70 ? "critical" : risk > 30 ? "warning" : "healthy") as any,
    };
  }).sort((a, b) => b.risk - a.risk);

  const alerts: Alert[] = [];
  for (const g of gpus) {
    if (g.status === "critical") alerts.push({ id: alerts.length + 1, severity: "critical", title: `${g.id} failure risk ${100 - g.healthPct}%`, source: "Predictive ML", ageS: 0, recommendation: `Drain workloads off ${g.id} — rising ECC + temperature` });
    else if (g.status === "draining") alerts.push({ id: alerts.length + 1, severity: "warning", title: `${g.id} draining · risk ${100 - g.healthPct}%`, source: "Scheduler", ageS: 12, recommendation: `Migrating sessions to a healthy ${g.tier} pod` });
    else if (g.memPct > 88) alerts.push({ id: alerts.length + 1, severity: "warning", title: `${g.id} memory pressure ${g.memPct}%`, source: "DCGM", ageS: 40, recommendation: `Rebalance ${g.tier} load` });
  }
  alerts.push({ id: alerts.length + 1, severity: "info", title: "Autoscaler pre-warmed 2 pods", source: "Scheduler", ageS: 120, recommendation: "No action — predicted spike absorbed" });

  const worst = predictions[0];
  const insights: Insight[] = [
    { id: 1, kind: "savings", text: `Semantic cache absorbed ${round(semHit)}% of traffic that would otherwise hit GPUs.`, impact: `+$${Math.round(savedToday * 0.32).toLocaleString()} today`, confidence: 94 },
    { id: 2, kind: "risk", text: `${worst.gpu} health at ${100 - worst.risk}% — ${worst.drivers[0].toLowerCase()}.`, impact: worst.recommendation, confidence: worst.confidence },
    { id: 3, kind: "tuning", text: `Cache hit ratio is ${cacheHit > 87 ? "strong" : "softening"}; ${cacheHit > 87 ? "hold threshold at 0.85" : "consider lowering to 0.84 off-peak"}.`, impact: cacheHit > 87 ? "stable" : "est. +2.1% hit", confidence: 82 },
    { id: 4, kind: "perf", text: `${avgUtil > 74 ? "Premium tier running hot — watch queues." : "Premium GPUs underutilized — shift traffic down-tier."}`, impact: avgUtil > 74 ? "monitor" : "est. +$120/day", confidence: 78 },
    { id: 5, kind: "forecast", text: `Traffic trending ${series.rps[59].v > series.rps[40].v ? "up" : "down"} — forecaster ${series.rps[59].v > series.rps[40].v ? "pre-warming 2 pods" : "holding capacity"}.`, impact: "autoscaler engaged", confidence: 88 },
  ];

  const dist = [
    { tier: "Economy" as Tier, pct: 50 + Math.round((fleetUtilAt(t) - 60) / 6) },
    { tier: "Standard" as Tier, pct: 34 },
    { tier: "Premium" as Tier, pct: 16 },
  ];
  const difficulty = round(0.34 + Math.sin(t / 60) * 0.12, 2);

  const pods: K8sPod[] = buildPods(t);
  const links: NetLink[] = [
    netlink(t, "Gateway", "Redis", 0.6, 940, 0.9),
    netlink(t, "Gateway", "FAISS", 1.1, 720, 1.1),
    netlink(t, "Gateway", "GPU Pool", 3.4, 6100, 3.6),
    netlink(t, "Gateway", "Prometheus", 2.0, 210, 2.1),
    netlink(t, "DCGM", "Prometheus", 1.5, 180, 1.6),
  ];

  return {
    t: Math.round(t), loading: false, source: "live",
    kpis: {
      rps, cacheHitPct: cacheHit, semanticHitPct: semHit, exactHitPct: exactHit,
      gpuSavedReqs: Math.round(rps * (cacheHit / 100) * 60), moneySavedToday: savedToday, moneySavedTotal: savedTotal,
      p50: p50At(t), p95: p95At(t), p99: p99At(t), gpuUtilPct: avgUtil, healthyNodes: healthy, totalNodes: gpus.length,
      queueDepth, gpuMemPct: avgMem, gpuTempC: avgTemp, gpuPowerW: totPower, activeGpus: gpus.filter((g) => g.status !== "offline").length,
    },
    gpus, feed, predictions,
    semantic: {
      indexSize: 180_000 + Math.round((t % 3600) * 12), threshold: 0.85, searchP95Ms: round(1.1 + Math.abs(Math.sin(t / 20)) * 0.6, 2),
      hitPct: semHit, exactPct: exactHit, missesPerMin: Math.round(rps * (1 - cacheHit / 100) * 60),
      growth: trail(t, 40, 4, (tt) => 180_000 + Math.round((tt % 3600) * 12)),
      topQueries: QUERIES.map((q, i) => ({ q, hits: Math.round(9200 - i * 1100 + Math.sin(t / 30 + i) * 180), sim: round(0.99 - i * 0.02, 2) })),
      simDist: [
        { bucket: "0.5–0.6", count: 40 }, { bucket: "0.6–0.7", count: 120 }, { bucket: "0.7–0.8", count: 380 },
        { bucket: "0.8–0.85", count: 520 }, { bucket: "0.85–0.9", count: 1180 }, { bucket: "0.9–1.0", count: 1640 },
      ],
    },
    router: { difficulty, confidence: round(90 + Math.sin(t / 25) * 5, 0), decision: difficulty < 0.4 ? "Economy" : difficulty < 0.7 ? "Standard" : "Premium", dist, savedUsd: Math.round(savedToday * 0.62), throughput: series.rps },
    scheduler: {
      placements: gpus.map((g) => ({ gpu: g.id, tier: g.tier, util: g.utilPct, jobs: g.activeJobs, queue: g.queue, status: g.status })),
      actions: [
        { text: `Migrated sessions off ${worst.gpu}`, kind: "warning", ageS: 8 },
        { text: `Balanced Standard queue → ${gpus.find((g) => g.tier === "Standard")?.id}`, kind: "info", ageS: 26 },
        { text: `Pre-warmed ${gpus.find((g) => g.tier === "Economy")?.id}`, kind: "info", ageS: 44 },
        { text: `Affinity kept session on ${gpus.find((g) => g.tier === "Premium")?.id}`, kind: "info", ageS: 61 },
      ],
    },
    k8s: { pods, namespaces: [
      { name: "cachemind", pods: 9, cpuPct: Math.round(metric(t, { base: 46, amp: 8, period: 40, noise: 5, speed: 6, min: 20, max: 80, seed: 0.2 })), memPct: 58 },
      { name: "gpu-operator", pods: 6, cpuPct: 22, memPct: 34 },
      { name: "monitoring", pods: 5, cpuPct: 30, memPct: 41 },
      { name: "kube-system", pods: 12, cpuPct: 18, memPct: 27 },
    ] },
    network: { links },
    perf: { latency, throughput: series.rps, p50: p50At(t), p95: p95At(t), p99: p99At(t) },
    cost: {
      today: savedToday, week: Math.round(savedToday * 6.4), month: Math.round(savedToday * 27.5), avoidedToday: savedToday,
      gpuSavings: Math.round(savedToday * 0.68), cacheSavings: Math.round(savedToday * 0.32), projectedMonth: Math.round(savedToday * 30),
      roi: round(4.2 + Math.sin(t / 50) * 0.3, 1),
      series: Array.from({ length: 48 }, (_, k) => { const tt = t - (47 - k) * 30; return { t: k, without: round(40 + (k * 1.6), 1), with: round(6 + k * 0.22, 1) }; }),
    },
    alerts, insights, series,
  };
}

function netlink(t: number, from: string, to: string, base: number, bw: number, jitter: number): NetLink {
  const lat = round(base + Math.abs(Math.sin(t / 6)) * jitter, 2);
  const loss = round(Math.max(0, (Math.sin(t / 11) * 0.03)), 2);
  return { from, to, latencyMs: lat, bandwidthMbps: Math.round(bw * (0.9 + Math.abs(Math.sin(t / 8)) * 0.15)), packetLossPct: loss, status: loss > 0.04 ? "warning" : "healthy" };
}

function buildPods(t: number): K8sPod[] {
  const base: K8sPod[] = [
    { name: "cachemind-gateway-7f4c", namespace: "cachemind", node: "node-a", status: "Running", restarts: 0, cpuPct: 46, memMb: 1180, replicas: "3/3" },
    { name: "cachemind-gateway-7f4d", namespace: "cachemind", node: "node-b", status: "Running", restarts: 0, cpuPct: 51, memMb: 1240, replicas: "3/3" },
    { name: "redis-master-0", namespace: "cachemind", node: "node-a", status: "Running", restarts: 0, cpuPct: 18, memMb: 640, replicas: "1/1" },
    { name: "faiss-index-0", namespace: "cachemind", node: "node-b", status: "Running", restarts: 0, cpuPct: 33, memMb: 2100, replicas: "1/1" },
    { name: "router-lgbm-6b21", namespace: "cachemind", node: "node-c", status: "Running", restarts: 1, cpuPct: 22, memMb: 480, replicas: "2/2" },
    { name: "dcgm-exporter-8x2", namespace: "gpu-operator", node: "node-d", status: "Running", restarts: 0, cpuPct: 9, memMb: 210, replicas: "4/4" },
    { name: "prometheus-server-0", namespace: "monitoring", node: "node-c", status: "Running", restarts: 0, cpuPct: 28, memMb: 1580, replicas: "1/1" },
    { name: "forecaster-holt-0", namespace: "cachemind", node: "node-b", status: "Running", restarts: 0, cpuPct: 14, memMb: 320, replicas: "1/1" },
  ];
  return base.map((p) => ({ ...p, cpuPct: Math.max(4, Math.min(92, p.cpuPct + Math.round(Math.sin(t / 10 + p.cpuPct) * 6))) }));
}
