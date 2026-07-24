// Mission Control v2 — domain model. One coherent snapshot every subsystem reads from.
// The demo engine, live client, and replay engine all produce this same MissionData shape.

export type Mode = "demo" | "live" | "replay";
export type Health = "healthy" | "warning" | "critical" | "draining" | "idle" | "busy" | "offline";
export type Severity = "critical" | "warning" | "info";
export type Tier = "Economy" | "Standard" | "Premium";
export type Path = "exact" | "semantic" | "gpu";

export type Point = { t: number; v: number };

export interface Kpis {
  rps: number;
  cacheHitPct: number;
  semanticHitPct: number;
  exactHitPct: number;
  gpuSavedReqs: number;
  moneySavedToday: number;
  moneySavedTotal: number;
  p50: number;
  p95: number;
  p99: number;
  gpuUtilPct: number;
  healthyNodes: number;
  totalNodes: number;
  queueDepth: number;
  gpuMemPct: number;
  gpuTempC: number;
  gpuPowerW: number;
  activeGpus: number;
}

export interface Gpu {
  id: string;
  node: string;
  tier: Tier;
  model: string;
  status: Health;
  utilPct: number;
  memPct: number;
  memTotalGb: number;
  tempC: number;
  powerW: number;
  powerCapW: number;
  fanPct: number;
  queue: number;
  activeJobs: number;
  eccErrors: number;
  xidCount: number;
  healthPct: number;
  costPerHr: number;
  spark: number[];
}

export interface ReqEvent {
  id: number;
  path: Path;
  tier: Tier | "—";
  latencyMs: number;
  costUsd: number;
  similarity?: number;
  gpu: string;
  reason: string;
}

export interface Prediction {
  gpu: string;
  risk: number; // 0..100
  rulHours: number;
  confidence: number;
  drivers: string[];
  recommendation: string;
  status: Health;
}

export interface Alert {
  id: number;
  severity: Severity;
  title: string;
  source: string;
  ageS: number;
  recommendation: string;
}

export interface Insight {
  id: number;
  kind: "savings" | "perf" | "risk" | "forecast" | "tuning";
  text: string;
  impact: string;
  confidence: number;
}

export interface K8sPod {
  name: string;
  namespace: string;
  node: string;
  status: "Running" | "Pending" | "CrashLoopBackOff" | "Succeeded";
  restarts: number;
  cpuPct: number;
  memMb: number;
  replicas: string;
}

export interface NetLink {
  from: string;
  to: string;
  latencyMs: number;
  bandwidthMbps: number;
  packetLossPct: number;
  status: Health;
}

export interface MissionData {
  t: number;
  loading: boolean;
  source: Mode;
  kpis: Kpis;
  gpus: Gpu[];
  feed: ReqEvent[];
  predictions: Prediction[];
  semantic: {
    indexSize: number;
    threshold: number;
    searchP95Ms: number;
    hitPct: number;
    exactPct: number;
    growth: Point[];
    topQueries: { q: string; hits: number; sim: number }[];
    simDist: { bucket: string; count: number }[];
    missesPerMin: number;
  };
  router: {
    difficulty: number;
    confidence: number;
    decision: Tier;
    dist: { tier: Tier; pct: number }[];
    savedUsd: number;
    throughput: Point[];
  };
  scheduler: {
    placements: { gpu: string; tier: Tier; util: number; jobs: number; queue: number; status: Health }[];
    actions: { text: string; kind: Severity; ageS: number }[];
  };
  k8s: {
    pods: K8sPod[];
    namespaces: { name: string; pods: number; cpuPct: number; memPct: number }[];
  };
  network: { links: NetLink[] };
  perf: { latency: { t: number; p50: number; p95: number; p99: number }[]; throughput: Point[]; p50: number; p95: number; p99: number };
  cost: {
    today: number;
    week: number;
    month: number;
    avoidedToday: number;
    gpuSavings: number;
    cacheSavings: number;
    projectedMonth: number;
    roi: number;
    series: { t: number; without: number; with: number }[];
  };
  alerts: Alert[];
  insights: Insight[];
  series: { rps: Point[]; cacheHit: Point[]; cost: Point[]; gpuUtil: Point[]; semanticHit: Point[]; latency: Point[] };
}

export const MODULES = [
  { k: "overview", label: "Overview", group: "Operations", icon: "grid" },
  { k: "request-flow", label: "Request Flow", group: "Operations", icon: "flow" },
  { k: "semantic-cache", label: "Semantic Cache", group: "Intelligence", icon: "vector" },
  { k: "ai-router", label: "AI Router", group: "Intelligence", icon: "route" },
  { k: "gpu-cluster", label: "GPU Cluster", group: "Infrastructure", icon: "chip" },
  { k: "predictive", label: "Predictive Maintenance", group: "Infrastructure", icon: "shield" },
  { k: "scheduler", label: "Smart Scheduler", group: "Infrastructure", icon: "layers" },
  { k: "kubernetes", label: "Kubernetes", group: "Infrastructure", icon: "k8s" },
  { k: "network", label: "Network", group: "Infrastructure", icon: "network" },
  { k: "performance", label: "Performance", group: "Analytics", icon: "gauge" },
  { k: "cost", label: "Cost Analytics", group: "Analytics", icon: "coin" },
  { k: "alerts", label: "Alerts", group: "Analytics", icon: "bell" },
  { k: "insights", label: "AI Insights", group: "Analytics", icon: "spark" },
  { k: "settings", label: "Settings", group: "System", icon: "gear" },
] as const;

export type ModuleKey = (typeof MODULES)[number]["k"];
