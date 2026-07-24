// Mirrors the gateway's GET /state shape (version 1). One source of truth for the UI.

export interface GatewaySummary {
  total_saved_usd: number;
  total_cost_usd: number;
  cache_hit_rate: number;      // 0..1
  requests_total: number;
  requests_per_sec: number;
  p95_latency_ms: number;
  p95_baseline_ms: number;
}

export interface Pod {
  id: string;
  tier: string;
  queue_depth: number;
  failure_risk: number;        // 0..1
  status: string;              // "healthy" | "at_risk"
  warm_sessions: number;
}

export interface TimeseriesPoint {
  t: number;
  hit_rate: number;
  cost_saved: number;
}

export interface GatewayState {
  version: number;
  timestamp: number;
  summary: GatewaySummary;
  tiers: Record<string, number>;
  pods: Pod[];
  cache: { exact_hits: number; semantic_hits: number; misses: number };
  forecast: {
    actual: number[];
    predicted: number[];
    prewarmed_pods: number;
    forecast_rate?: number;
    current_rate?: number;
  };
  timeseries: { points: TimeseriesPoint[] };
}
