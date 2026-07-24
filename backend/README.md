# CacheMind — Mission Control Backend

Modular, production-shaped FastAPI backend that powers the Mission Control **Live** UI.
The frontend consumes REST (`/api/*`) + a WebSocket (`/ws`) and never knows whether the
telemetry comes from the **synthetic engine today** or **real NVIDIA DCGM / Prometheus
tomorrow** — that swap lives entirely in the service layer.

## Architecture

```
Synthetic Metric Engine  ──►  Service Layer  ──►  API (/api/*, /ws, /metrics)  ──►  Mission Control UI
   (stateful, seeded)          (business logic)      (FastAPI)                       (unchanged)
```

```
backend/app/
  config/       settings (env-driven)
  services/     synthetic_engine · gpu_cluster · router · exact_cache · semantic_cache
                metrics_engine (orchestrator) · insight_engine · alert_engine · replay_engine
  monitoring/   prometheus_exporter
  api/          rest (/api/*) · gateway (/v1/chat/completions) · websocket (/ws)
  db/           redis_client · postgres        models/  records (SQLAlchemy)
  schemas/      mission (Pydantic contract)     ml/      (LightGBM / MiniLM hooks)
  main.py       app wiring + background engine loop
```

## Services

| # | Service | Role |
|---|---------|------|
| 1 | Gateway | Real request path — exact→semantic→router pipeline, latency, logging |
| 2 | Exact Cache | Redis hash lookup + TTL (in-memory fallback) |
| 3 | Semantic Cache | MiniLM + FAISS similarity, configurable threshold |
| 4 | Cost-Aware Router | Difficulty classification → Economy / Standard / Premium |
| 5 | Synthetic GPU Cluster | 8 GPU simulators — temp/mem/util/power/queue/health/ECC |
| 6 | Metrics Engine | Orchestrates all subsystems → one `MissionData` snapshot |
| 7 | Metrics API | `/api/live` `/api/metrics` `/api/gpu` `/api/cache` `/api/router` `/api/alerts` `/api/insights` |
| 8 | WebSocket | Pushes typed events every 2s (`/ws`) |
| 9 | Prometheus Exporter | `/metrics` (prometheus_client) |
| 10 | Replay Engine | Metrics timeline buffer + `/api/replay/*` |
| 11 | AI Insight Engine | Recommendation cards (savings / risk / tuning / forecast) |
| 12 | Alert Engine | Info / Warning / Critical alerts |

## Synthetic metric engine

Stateful — **no raw `random()` per value**. Each `Signal` combines **seasonality**
(sinusoid), **trend/noise** (momentum random-walk), **spikes** (probabilistic) and
**recovery** (decay). GPUs run a health state machine (degrade → critical → drain →
recover). Every reading is a smooth continuation of the last, like real telemetry.

## WebSocket events
`metric_update` · `gpu_update` · `cache_update` · `router_update` · `alert_update` ·
`prediction_update` · `request_update` — one snapshot fans out to all seven each cycle.

## Prometheus metrics
`cachemind_cache_hit_ratio` · `cachemind_semantic_cache_hit` · `cachemind_gpu_utilization` ·
`cachemind_gpu_temperature` · `cachemind_gpu_power_watts` · `cachemind_gpu_queue` ·
`cachemind_gpu_memory` · `cachemind_latency_p50_ms` · `cachemind_latency_p95_ms` ·
`cachemind_requests_per_sec` · `cachemind_cost_saved_usd_today` · `cachemind_router_distribution`

## Run

**Spine only (local, Python 3.11+ — no Redis/FAISS/PostgreSQL needed):**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --port 8080 --reload
```

**Full stack (Redis + PostgreSQL + semantic cache):**
```bash
cd backend
docker compose up --build
```

## Connecting the UI

The Next.js `/api/live` route proxies to this backend (`LIVE_BACKEND_URL`, default
`http://localhost:8080/api/live`) and falls back to its built-in synthetic generator if
the backend is down — so the UI works with or without the backend, unchanged. Point the
provider's WebSocket at `/ws` to switch from polling to push with zero UI redesign.
