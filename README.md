# CacheMind

A smart **inference gateway** that sits in front of any LLM serving cluster and, on every
request, makes coordinated decisions through a **shared state store (the control loop)**:
serve from cache, else route to the cheapest capable model tier and the healthiest/warmest
pod, while forecasting demand and predicting pod failures. Runs **CPU-only** with a **mocked
GPU backend** — fully demoable without a single GPU.

> The novelty isn't any single subsystem. Cache, router, forecaster, and failure predictor
> all read/write **one shared state store**, so every decision is globally coherent. We didn't
> build another caching layer — we built a coordination brain.

## Status

- [x] **Phase 1 — Backend spine** (exact cache + router + mock pool + state store + `/state`)
- [x] **Phase 2 — Semantic cache (MiniLM + FAISS) + full Docker stack** (gateway + redis + prometheus + grafana)
- [x] **Phase 3 — Next.js dashboard v1** (live metric cards + cost/hit-rate charts + tier donut + pod grid)
- [x] **Phase 4 — ML difficulty router** (LightGBM, 94% held-out) + session affinity + pod scoring
- [x] **Phase 5 — Failure predictor** (DCGM telemetry, recall 0.92 / AUC 0.93, "pod goes red" reroute) **+ demand forecaster** (Holt, forecast-vs-actual)
- [x] **Phase 6 — Impact eval + Locust load test + tests** (Prometheus/Grafana already up)

## Impact numbers (the pitch)

`docker compose exec gateway python -m benchmarks.eval` — same 600-request trace, both modes:

| Metric | Baseline | CacheMind | Delta |
|---|---|---|---|
| **Cost** | $0.2425 | $0.0322 | **−86.7%** |
| Mean latency | 4516 ms | 610 ms | −86.5% |
| p95 latency | 5863 ms | 4379 ms | −25.3% |
| Cache hit rate | 0% | 74.8% | — |

Load test (scale proof): `docker compose exec gateway locust -f loadtest/locustfile.py --host http://localhost:8000 --headless -u 50 -r 10 -t 60s` → 0 failures at ~25 req/s, median 34 ms.

Tests: `docker compose exec gateway python -m pytest tests/ -q` → 9 passing.

## Quickstart (spine — Python 3.14 local, no Docker needed)

```bash
python -m venv .venv
.venv/Scripts/python.exe -m pip install fastapi "uvicorn[standard]" pydantic redis prometheus-client httpx
.venv/Scripts/python.exe -m uvicorn gateway.main:app --port 8000
```

Then:

```bash
curl http://localhost:8000/health
curl -X POST http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"what is a GPU"}],"conversation_id":"c1"}'
curl http://localhost:8000/state          # what the dashboard polls
```

Smoke test the whole pipeline:

```bash
.venv/Scripts/python.exe -m tests.smoke
```

## Full stack (semantic cache + redis + prometheus + grafana — Docker)

```bash
cd infra
docker compose up --build       # gateway :8000, redis :6379, prometheus :9090, grafana :3001
```

- Gateway (semantic cache enabled): http://localhost:8000/health
- Prometheus: http://localhost:9090  ·  Grafana: http://localhost:3001 (anonymous admin)
- Stop: `docker compose down`

Semantic cache lives here (needs faiss/sentence-transformers). Threshold is `semantic_threshold`
in `gateway/config.py` (default 0.85). Verify a paraphrase hit:

```bash
curl -X POST localhost:8000/v1/chat/completions -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"what is a GPU"}]}'        # miss (seeds)
curl -X POST localhost:8000/v1/chat/completions -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"explain what a GPU is"}]}' # -> cache=semantic, cost 0
```

## Dashboard (Next.js — judge-facing UI)

```bash
cd dashboard
npm install
npm run dev        # http://localhost:3000  (polls the gateway's /state every 1s)
```

> **This machine's C: drive is near-full.** Point npm/Next caches at D: so installs/builds don't
> fill C: (the SWC binary is already vendored into `node_modules` as an optionalDependency):
> ```bash
> TEMP="D:/cachemind-cache/tmp" TMP="D:/cachemind-cache/tmp" npm run dev
> ```
> The gateway must be running (Docker stack) so the dashboard has `/state` to poll.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `POST /v1/chat/completions` | OpenAI-shaped inference; returns an `x-cachemind` header with the decision |
| `GET /state` | full control-loop snapshot (the dashboard polls this) |
| `GET /health` | liveness |
| `GET /metrics` | Prometheus metrics |
| `POST /admin/degrade` | flip a pod into a degrading state (demo: "pod goes red") |
| `POST /admin/heal` | reset all pods |

## Architecture

```
Request -> [ exact cache -> semantic cache -> router (tier + pod) -> mock GPU pool ]
                                   |  reads/writes
                        SHARED STATE STORE  <- the control loop
                                   |
                 forecaster (pre-warm) + failure predictor (reroute)
```

Heavy ML deps (faiss, lightgbm, sentence-transformers) run in Docker/Python 3.11 from Phase 2 on.
