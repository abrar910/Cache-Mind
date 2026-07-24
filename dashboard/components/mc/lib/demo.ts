// Demo engine — a single coherent simulation of the whole CacheMind cluster.
// One step() advances every subsystem together so the story stays consistent:
// traffic drives GPU load, cache grows and absorbs traffic, a degrading GPU raises
// a prediction which raises an alert which the scheduler reacts to. Everything moves.

import { clamp, irnd, pick, rnd, round, seedSeries } from "./format";
import type { Alert, Gpu, Insight, K8sPod, MissionData, NetLink, Point, Prediction, ReqEvent, Tier } from "./types";

const TIERS: Tier[] = ["Economy", "Standard", "Premium"];
const GPU_MODEL: Record<Tier, string> = { Economy: "L4 · 7B", Standard: "A100 · 34B", Premium: "H100 · 120B" };
const COST_HR: Record<Tier, number> = { Economy: 1.1, Standard: 3.9, Premium: 11.4 };

const GPU_DEFS: { id: string; node: string; tier: Tier }[] = [
  { id: "gpu-a1", node: "node-01", tier: "Economy" },
  { id: "gpu-a2", node: "node-01", tier: "Economy" },
  { id: "gpu-a3", node: "node-02", tier: "Economy" },
  { id: "gpu-b1", node: "node-02", tier: "Standard" },
  { id: "gpu-b2", node: "node-03", tier: "Standard" },
  { id: "gpu-b3", node: "node-03", tier: "Standard" },
  { id: "gpu-c1", node: "node-04", tier: "Premium" },
  { id: "gpu-c2", node: "node-04", tier: "Premium" },
];

const QUERIES = [
  "How do I reset my password?", "Summarize this contract", "What is a transformer model?",
  "Translate to French", "Explain quantum entanglement", "Write a SQL join",
  "Best practices for REST APIs", "What is CUDA?", "Debug this stack trace",
  "Generate unit tests", "Define latency vs throughput", "Optimize this loop",
];

let feedId = 1;
let alertId = 1;

type EngineState = {
  tick: number;
  gpus: GpuState[];
  reqTotal: number;
  exactHits: number;
  semanticHits: number;
  misses: number;
  savedTotal: number;
  savedToday: number;
  costToday: number;
  indexSize: number;
  feed: ReqEvent[];
  alerts: Alert[];
  series: Record<string, Point[]>;
  costSeries: { t: number; without: number; with: number }[];
  latSeries: { t: number; p50: number; p95: number; p99: number }[];
  growth: Point[];
  degradeTimer: number;
};

type GpuState = {
  id: string; node: string; tier: Tier;
  util: number; mem: number; temp: number; power: number; fan: number;
  queue: number; jobs: number; ecc: number; xid: number; risk: number;
  degrading: boolean; spark: number[];
};

function initGpu(d: { id: string; node: string; tier: Tier }, i: number): GpuState {
  return {
    ...d,
    util: 35 + i * 5, mem: 40 + i * 4, temp: 54 + i * 2, power: 180 + i * 12,
    fan: 45 + i * 3, queue: 0, jobs: irnd(1, 4), ecc: 0, xid: 0, risk: 0.04 + i * 0.01,
    degrading: false, spark: Array.from({ length: 24 }, () => 35 + i * 5),
  };
}

const push = (arr: Point[], p: Point, max = 60) => {
  arr.push(p);
  if (arr.length > max) arr.shift();
};

export function createDemoEngine() {
  const s: EngineState = {
    tick: 0,
    gpus: GPU_DEFS.map(initGpu),
    reqTotal: 1_284_000,
    exactHits: 540_000,
    semanticHits: 421_000,
    misses: 323_000,
    savedTotal: 48_210,
    savedToday: 3_940,
    costToday: 612,
    indexSize: 184_200,
    feed: [],
    alerts: [
      { id: alertId++, severity: "warning", title: "gpu-b2 memory pressure 88%", source: "DCGM", ageS: 380, recommendation: "Rebalance Premium load to gpu-c2" },
      { id: alertId++, severity: "info", title: "Autoscaler pre-warmed 2 pods", source: "Scheduler", ageS: 920, recommendation: "No action — predicted spike absorbed" },
    ],
    series: {
      rps: seedSeries(60, 1180, 220).map((p) => ({ t: p.t, v: Math.round(p.v) })),
      cacheHit: seedSeries(60, 86, 4).map((p) => ({ t: p.t, v: round(p.v, 1) })),
      cost: seedSeries(60, 560, 120).map((p) => ({ t: p.t, v: round(p.v, 1) })),
      gpuUtil: seedSeries(60, 72, 12).map((p) => ({ t: p.t, v: round(p.v) })),
      semanticHit: seedSeries(60, 33, 3).map((p) => ({ t: p.t, v: round(p.v, 1) })),
      latency: seedSeries(60, 42, 10).map((p) => ({ t: p.t, v: round(p.v) })),
    },
    costSeries: seedSeries(48, 0, 0).map((p, i) => ({ t: i, without: round(40 + i * 1.6 + (p.v || 0), 1), with: round(6 + i * 0.22, 1) })),
    latSeries: seedSeries(60, 0, 0).map((p, i) => ({ t: i, p50: 12 + Math.round(Math.sin(i * 0.4) * 3), p95: 40 + Math.round(Math.sin(i * 0.5) * 8), p99: 78 + Math.round(Math.sin(i * 0.6) * 14) })),
    growth: seedSeries(40, 0, 0).map((p, i) => ({ t: i, v: Math.round(120_000 + i * 1600) })),
    degradeTimer: 22,
  };

  function step(): MissionData {
    s.tick++;

    // --- traffic: sinusoidal daily-ish curve + noise ---
    const wave = Math.sin(s.tick * 0.12) * 260;
    const rps = clamp(Math.round(1180 + wave + rnd(-70, 90)), 640, 1720);
    const perTick = Math.round(rps / 6); // requests since last tick (~1.5s)

    // cache growth pushes hit rate up slowly, with noise
    const cacheHit = clamp(round(86.4 + Math.sin(s.tick * 0.05) * 2.2 + rnd(-0.5, 0.5), 1), 80, 94);
    const semHit = clamp(round(33 + Math.sin(s.tick * 0.06) * 2 + rnd(-0.4, 0.4), 1), 26, 40);
    const exactHit = round(cacheHit - semHit, 1);

    const newExact = Math.round(perTick * (exactHit / 100));
    const newSem = Math.round(perTick * (semHit / 100));
    const newMiss = Math.max(0, perTick - newExact - newSem);
    s.exactHits += newExact; s.semanticHits += newSem; s.misses += newMiss; s.reqTotal += perTick;
    s.indexSize += irnd(20, 90);

    // --- degrade lifecycle: occasionally push one GPU toward failure, then heal ---
    s.degradeTimer--;
    if (s.degradeTimer <= 0 && !s.gpus.some((g) => g.degrading)) {
      const victim = pick(s.gpus.filter((g) => g.tier !== "Economy"));
      victim.degrading = true;
      s.degradeTimer = irnd(40, 70);
    }

    // --- step each GPU ---
    const gpus: Gpu[] = s.gpus.map((g) => {
      const load = clamp((rps / 1720) * 100 * (g.tier === "Premium" ? 1.05 : g.tier === "Standard" ? 0.95 : 0.85), 8, 99);
      if (g.degrading) {
        g.risk = clamp(g.risk + rnd(0.01, 0.03), 0, 0.98);
        g.temp = clamp(g.temp + rnd(0.4, 1.4), 55, 91);
        g.ecc = clamp(g.ecc + rnd(0, 0.6), 0, 40);
        g.power = clamp(g.power + rnd(-6, 14), 160, g.tier === "Premium" ? 700 : 400);
        if (g.risk > 0.85) { g.degrading = false; } // scheduler drains → heals on next cycle
      } else {
        g.risk = clamp(g.risk + rnd(-0.02, 0.015), 0.02, 0.85);
        g.temp = clamp(g.temp + rnd(-1.5, 1.5), 48, 82);
        g.ecc = clamp(g.ecc - rnd(0, 0.3), 0, 40);
        g.power = clamp(g.power + rnd(-12, 12), 150, g.tier === "Premium" ? 640 : 360);
      }
      g.util = clamp(load + rnd(-8, 8), 5, 99);
      g.mem = clamp(g.mem + rnd(-4, 4), 24, 96);
      g.fan = clamp(g.fan + rnd(-4, 4), 30, 100);
      g.queue = Math.max(0, Math.round((load - 70) / 10 + rnd(-1, 1)));
      g.jobs = clamp(Math.round(g.util / 14 + rnd(-1, 1)), 0, 8);
      g.xid = g.ecc > 20 ? irnd(0, 2) : 0;
      g.spark = [...g.spark.slice(-23), Math.round(g.util)];

      const status = g.risk >= 0.8 ? "critical" : g.risk >= 0.55 ? "draining" : g.util > 82 ? "busy" : g.util < 12 ? "idle" : "healthy";
      const powerCap = g.tier === "Premium" ? 700 : g.tier === "Standard" ? 400 : 300;
      const memTotal = g.tier === "Premium" ? 80 : g.tier === "Standard" ? 40 : 24;
      return {
        id: g.id, node: g.node, tier: g.tier, model: GPU_MODEL[g.tier], status,
        utilPct: Math.round(g.util), memPct: Math.round(g.mem), memTotalGb: memTotal,
        tempC: Math.round(g.temp), powerW: Math.round(g.power), powerCapW: powerCap,
        fanPct: Math.round(g.fan), queue: g.queue, activeJobs: g.jobs,
        eccErrors: Math.round(g.ecc), xidCount: g.xid, healthPct: Math.round((1 - g.risk) * 100),
        costPerHr: COST_HR[g.tier], spark: g.spark,
      };
    });

    // --- money ---
    const baselineCostTick = perTick * 0.0031;      // everything to premium, no cache
    const actualCostTick = newMiss * 0.0016;         // only misses hit a (cheaper, routed) GPU
    const savedTick = Math.max(0, baselineCostTick - actualCostTick) * 1000; // scaled to $ story
    s.savedTotal += savedTick; s.savedToday += savedTick; s.costToday += actualCostTick * 1000;

    // --- request feed ---
    const evs: ReqEvent[] = Array.from({ length: 3 }, () => {
      const r = Math.random();
      const path = r < exactHit / 100 ? "exact" : r < cacheHit / 100 ? "semantic" : "gpu";
      const isGpu = path === "gpu";
      const tier: Tier = isGpu ? pick(TIERS) : "Economy";
      const gpu = isGpu ? pick(gpus.filter((x) => x.tier === tier)) : undefined;
      return {
        id: feedId++, path, tier: isGpu ? tier : "—",
        latencyMs: isGpu ? round(rnd(38, 128), 0) : round(rnd(0.4, 14), 1),
        costUsd: isGpu ? round(rnd(0.004, 0.06), 4) : 0,
        similarity: path === "semantic" ? round(rnd(0.85, 0.98), 2) : undefined,
        gpu: gpu?.id ?? "—",
        reason: path === "exact" ? "byte-identical match" : path === "semantic" ? "similarity ≥ 0.85" : `${tier} · cheapest capable tier`,
      };
    });
    s.feed = [...evs.reverse(), ...s.feed].slice(0, 40);

    // --- alerts driven by GPU state ---
    for (const g of gpus) {
      if (g.status === "critical" && !s.alerts.some((a) => a.title.includes(g.id))) {
        s.alerts.unshift({ id: alertId++, severity: "critical", title: `${g.id} failure risk ${100 - g.healthPct}%`, source: "Predictive ML", ageS: 0, recommendation: `Drain workloads off ${g.id} — rising ECC + temperature` });
      }
    }
    s.alerts = s.alerts.map((a) => ({ ...a, ageS: a.ageS + 1.5 })).slice(0, 14);

    // --- rolling series ---
    push(s.series.rps, { t: s.tick, v: rps });
    push(s.series.cacheHit, { t: s.tick, v: cacheHit });
    push(s.series.semanticHit, { t: s.tick, v: semHit });
    push(s.series.gpuUtil, { t: s.tick, v: Math.round(gpus.reduce((a, g) => a + g.utilPct, 0) / gpus.length) });
    push(s.series.cost, { t: s.tick, v: round(savedTick, 1) });
    const p50 = round(12 + Math.sin(s.tick * 0.3) * 2 + rnd(-1, 1), 0);
    const p95 = round(40 + Math.sin(s.tick * 0.4) * 8 + rnd(-3, 5), 0);
    const p99 = round(78 + Math.sin(s.tick * 0.5) * 14 + rnd(-6, 10), 0);
    push(s.series.latency, { t: s.tick, v: p95 });
    s.latSeries.push({ t: s.tick, p50, p95, p99 }); if (s.latSeries.length > 60) s.latSeries.shift();
    s.costSeries.push({ t: s.tick, without: round(40 + (s.tick % 48) * 1.6, 1), with: round(6 + (s.tick % 48) * 0.22, 1) }); if (s.costSeries.length > 48) s.costSeries.shift();
    s.growth.push({ t: s.tick, v: s.indexSize }); if (s.growth.length > 40) s.growth.shift();

    const healthy = gpus.filter((g) => g.status === "healthy" || g.status === "busy" || g.status === "idle").length;
    const avgUtil = Math.round(gpus.reduce((a, g) => a + g.utilPct, 0) / gpus.length);

    // --- predictions ---
    const predictions: Prediction[] = gpus
      .map((g) => {
        const risk = 100 - g.healthPct;
        return {
          gpu: g.id, risk, rulHours: Math.round(clamp(720 - risk * 8, 4, 720)), confidence: clamp(72 + Math.round(risk / 3), 70, 97),
          drivers: risk > 55 ? ["Rising ECC errors", "Temperature trend ↑", "Power draw variance"] : risk > 25 ? ["Elevated memory pressure"] : ["Nominal"],
          recommendation: risk > 55 ? "Drain workloads" : risk > 25 ? "Rebalance load" : "Monitor",
          status: (risk > 70 ? "critical" : risk > 30 ? "warning" : "healthy") as any,
        };
      })
      .sort((a, b) => b.risk - a.risk);

    // --- router ---
    const difficulty = round(clamp(0.34 + Math.sin(s.tick * 0.1) * 0.14 + rnd(-0.05, 0.05), 0.05, 0.95), 2);
    const decision: Tier = difficulty < 0.4 ? "Economy" : difficulty < 0.7 ? "Standard" : "Premium";
    const dist = [
      { tier: "Economy" as Tier, pct: 50 + Math.round(Math.sin(s.tick * 0.08) * 6) },
      { tier: "Standard" as Tier, pct: 34 },
      { tier: "Premium" as Tier, pct: 16 },
    ];

    // --- k8s ---
    const pods = buildPods(s.tick, gpus);
    const namespaces = [
      { name: "cachemind", pods: 9, cpuPct: clamp(44 + Math.round(Math.sin(s.tick * 0.1) * 8), 20, 80), memPct: 58 },
      { name: "gpu-operator", pods: 6, cpuPct: 22, memPct: 34 },
      { name: "monitoring", pods: 5, cpuPct: 30, memPct: 41 },
      { name: "kube-system", pods: 12, cpuPct: 18, memPct: 27 },
    ];

    // --- network ---
    const links: NetLink[] = [
      netlink("Gateway", "Redis", 0.6, 940, s.tick, 0.9),
      netlink("Gateway", "FAISS", 1.1, 720, s.tick, 1.1),
      netlink("Gateway", "GPU Pool", 3.4, 6100, s.tick, 3.6),
      netlink("Gateway", "Prometheus", 2.0, 210, s.tick, 2.1),
      netlink("DCGM", "Prometheus", 1.5, 180, s.tick, 1.6),
    ];

    // --- insights (the system narrates itself) ---
    const insights = buildInsights(s, { cacheHit, semHit, avgUtil, predictions, savedToday: s.savedToday, rps });

    const data: MissionData = {
      t: s.tick,
      loading: false,
      source: "demo",
      kpis: {
        rps, cacheHitPct: cacheHit, semanticHitPct: semHit, exactHitPct: exactHit,
        gpuSavedReqs: s.exactHits + s.semanticHits, moneySavedToday: Math.round(s.savedToday), moneySavedTotal: Math.round(s.savedTotal),
        p50, p95, p99, gpuUtilPct: avgUtil, healthyNodes: healthy, totalNodes: gpus.length, queueDepth: gpus.reduce((a, g) => a + g.queue, 0),
        gpuMemPct: Math.round(gpus.reduce((a, g) => a + g.memPct, 0) / gpus.length),
        gpuTempC: Math.round(gpus.reduce((a, g) => a + g.tempC, 0) / gpus.length),
        gpuPowerW: Math.round(gpus.reduce((a, g) => a + g.powerW, 0)),
        activeGpus: gpus.filter((g) => g.status !== "offline").length,
      },
      gpus,
      feed: s.feed,
      predictions,
      semantic: {
        indexSize: s.indexSize, threshold: 0.85, searchP95Ms: round(1.2 + rnd(-0.2, 0.4), 2), hitPct: semHit, exactPct: exactHit,
        growth: [...s.growth], missesPerMin: Math.round(newMiss * 40),
        topQueries: QUERIES.slice(0, 6).map((q, i) => ({ q, hits: Math.round(9200 - i * 1100 + rnd(-200, 200)), sim: round(0.99 - i * 0.02, 2) })),
        simDist: [
          { bucket: "0.5–0.6", count: 40 }, { bucket: "0.6–0.7", count: 120 }, { bucket: "0.7–0.8", count: 380 },
          { bucket: "0.8–0.85", count: 520 }, { bucket: "0.85–0.9", count: 1180 }, { bucket: "0.9–1.0", count: 1640 },
        ],
      },
      router: { difficulty, confidence: clamp(0.9 + rnd(-0.06, 0.05), 0.7, 0.99) * 100, decision, dist, savedUsd: Math.round(s.savedToday * 0.62), throughput: [...s.series.rps] },
      scheduler: {
        placements: gpus.map((g) => ({ gpu: g.id, tier: g.tier, util: g.utilPct, jobs: g.activeJobs, queue: g.queue, status: g.status })),
        actions: [
          { text: `Migrated ${irnd(1, 4)} sessions off ${predictions[0].gpu}`, kind: "warning", ageS: 8 },
          { text: `Balanced Standard queue → ${gpus.find((g) => g.tier === "Standard")?.id}`, kind: "info", ageS: 26 },
          { text: `Pre-warmed ${gpus.find((g) => g.tier === "Economy")?.id}`, kind: "info", ageS: 44 },
          { text: `Affinity kept session on ${gpus.find((g) => g.tier === "Premium")?.id}`, kind: "info", ageS: 61 },
        ],
      },
      k8s: { pods, namespaces },
      network: { links },
      perf: { latency: [...s.latSeries], throughput: [...s.series.rps], p50, p95, p99 },
      cost: {
        today: Math.round(s.savedToday), week: Math.round(s.savedToday * 6.4), month: Math.round(s.savedToday * 27.5),
        avoidedToday: Math.round(s.savedToday), gpuSavings: Math.round(s.savedToday * 0.68), cacheSavings: Math.round(s.savedToday * 0.32),
        projectedMonth: Math.round(s.savedToday * 30), roi: round(4.2 + Math.sin(s.tick * 0.05) * 0.3, 1), series: [...s.costSeries],
      },
      alerts: [...s.alerts],
      insights,
      series: {
        rps: [...s.series.rps], cacheHit: [...s.series.cacheHit], cost: [...s.series.cost],
        gpuUtil: [...s.series.gpuUtil], semanticHit: [...s.series.semanticHit], latency: [...s.series.latency],
      },
    };
    return data;
  }

  return { step };
}

function netlink(from: string, to: string, base: number, bw: number, tick: number, jitter: number): NetLink {
  const lat = round(base + Math.abs(Math.sin(tick * 0.2)) * jitter + rnd(0, 0.4), 2);
  const loss = round(Math.max(0, rnd(-0.02, 0.06)), 2);
  return { from, to, latencyMs: lat, bandwidthMbps: Math.round(bw * (0.85 + rnd(0, 0.25))), packetLossPct: loss, status: loss > 0.04 ? "warning" : "healthy" };
}

function buildPods(tick: number, gpus: Gpu[]): K8sPod[] {
  const base: K8sPod[] = [
    { name: "cachemind-gateway-7f4c", namespace: "cachemind", node: "node-01", status: "Running", restarts: 0, cpuPct: 46, memMb: 1180, replicas: "3/3" },
    { name: "cachemind-gateway-7f4d", namespace: "cachemind", node: "node-02", status: "Running", restarts: 0, cpuPct: 51, memMb: 1240, replicas: "3/3" },
    { name: "redis-master-0", namespace: "cachemind", node: "node-01", status: "Running", restarts: 0, cpuPct: 18, memMb: 640, replicas: "1/1" },
    { name: "faiss-index-0", namespace: "cachemind", node: "node-02", status: "Running", restarts: 0, cpuPct: 33, memMb: 2100, replicas: "1/1" },
    { name: "router-lgbm-6b21", namespace: "cachemind", node: "node-03", status: "Running", restarts: 1, cpuPct: 22, memMb: 480, replicas: "2/2" },
    { name: "dcgm-exporter-8x2", namespace: "gpu-operator", node: "node-04", status: "Running", restarts: 0, cpuPct: 9, memMb: 210, replicas: "4/4" },
    { name: "prometheus-server-0", namespace: "monitoring", node: "node-03", status: "Running", restarts: 0, cpuPct: 28, memMb: 1580, replicas: "1/1" },
    { name: "forecaster-holt-0", namespace: "cachemind", node: "node-02", status: tick % 90 > 84 ? "Pending" : "Running", restarts: 0, cpuPct: 14, memMb: 320, replicas: "1/1" },
  ];
  return base.map((p) => ({ ...p, cpuPct: clamp(p.cpuPct + Math.round(Math.sin(tick * 0.1) * 6), 4, 92) }));
}

function buildInsights(s: EngineState, ctx: { cacheHit: number; semHit: number; avgUtil: number; predictions: Prediction[]; savedToday: number; rps: number }): Insight[] {
  const worst = ctx.predictions[0];
  const out: Insight[] = [
    { id: 1, kind: "savings", text: `Semantic cache absorbed ${round(ctx.semHit)}% of traffic that would otherwise hit GPUs.`, impact: `+${round(s.savedToday * 0.32).toLocaleString()} today`, confidence: 94 },
    { id: 2, kind: "risk", text: `${worst.gpu} health at ${100 - worst.risk}% — ${worst.drivers[0].toLowerCase()}.`, impact: `${worst.recommendation}`, confidence: worst.confidence },
    { id: 3, kind: "tuning", text: `Similarity threshold 0.85 is conservative; lowering to 0.84 off-peak could raise hit rate.`, impact: "est. +2.1% hit", confidence: 81 },
    { id: 4, kind: "forecast", text: `Traffic trending up — forecaster predicts a spike in ~${5 + (s.tick % 4)} min.`, impact: "pre-warming 2 pods", confidence: 88 },
    { id: 5, kind: "perf", text: `Premium tier utilization is ${ctx.avgUtil > 70 ? "high" : "low"} relative to Economy; router rebalancing.`, impact: ctx.avgUtil > 70 ? "watch queues" : "shift 12% down-tier", confidence: 76 },
  ];
  return out;
}
