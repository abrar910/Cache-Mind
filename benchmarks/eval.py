"""Impact evaluation — the number that defends the 20 'Real-world Impact' marks.

Runs the SAME request trace through two modes with an identical cost/latency model:

  BASELINE   : no cache, naive round-robin, every request to the premium tier.
  CACHEMIND  : full pipeline (exact + semantic cache, ML difficulty routing).

Reports: cost saved %, p95 latency reduction, cache hit rate, and how many requests
were served at zero GPU cost. Deterministic (seeded) so it's reproducible in the pitch.

Run inside the Docker/Py3.11 image (needs faiss/sentence-transformers/lightgbm):
  docker compose run --rm gateway python -m benchmarks.eval
"""
from __future__ import annotations

import random
import statistics
import tempfile

from gateway.cache.exact import ExactCache
from gateway.cache.semantic import SemanticCache
from gateway.config import TIERS, estimate_tokens
from gateway.router import classify_difficulty, difficulty_to_tier
from gateway.state.store import StateStore

# latency model (ms) for cache hits; misses use the sampled tier backend latency
EXACT_HIT_MS = 2.0
SEMANTIC_HIT_MS = 15.0     # an embedding lookup, but zero backend compute
RESPONSE_TOKENS = 128


# --------------------------------------------------------------------- trace
_COMMON = [
    "what is a gpu", "how does caching work", "what is kubernetes",
    "explain redis", "what is a transformer model", "how do i reset my password",
]
_PARAPHRASE = {
    "what is a gpu": "explain what a gpu is",
    "how does caching work": "how does a cache actually work",
    "what is kubernetes": "can you explain kubernetes",
    "explain redis": "give me an overview of redis",
    "what is a transformer model": "explain the transformer model",
    "how do i reset my password": "steps to reset my password",
}
_UNIQUE_EASY = ["what is {t}", "define {t}", "who created {t}", "when was {t} released"]
_UNIQUE_MED = ["how do i install {t}", "explain how {t} works", "pros and cons of {t}",
               "compare {t} to alternatives", "best practices for {t}"]
_UNIQUE_HARD = [
    "prove {t} converges and derive the bound",
    "design a fault-tolerant {t} system and prove correctness",
    "optimize the {t} algorithm and analyze its complexity",
    "debug the race condition in {t} and prove a fix",
]
# Wide, diverse topic pool so 'unique' queries are genuinely different and mostly
# MISS the cache (a conservative, defensible workload — real traffic is even more repetitive).
_TOPICS = [
    "python", "docker", "faiss", "a scheduler", "postgres", "a graph database",
    "rust", "kafka", "terraform", "a load balancer", "grpc", "webassembly",
    "a bloom filter", "raft consensus", "a b-tree", "vector search", "kv caching",
    "a message queue", "sharding", "a reverse proxy", "quantization", "rag pipelines",
    "a state machine", "backpressure", "a ring buffer",
]


def build_trace(n: int = 600, seed: int = 3) -> list[str]:
    """35% exact repeats + 15% paraphrases + 50% diverse unique queries.
    Deliberately conservative so the reported savings hold up to scrutiny."""
    rng = random.Random(seed)
    trace: list[str] = []
    for _ in range(n):
        r = rng.random()
        if r < 0.35:                              # exact repeat of a common query
            trace.append(rng.choice(_COMMON))
        elif r < 0.50:                            # paraphrase -> semantic hit
            trace.append(_PARAPHRASE[rng.choice(_COMMON)])
        else:                                     # diverse unique miss, varied difficulty
            bucket = rng.choice([_UNIQUE_EASY, _UNIQUE_MED, _UNIQUE_HARD])
            trace.append(rng.choice(bucket).replace("{t}", rng.choice(_TOPICS)))
    return trace


# --------------------------------------------------------------------- cost/latency helpers
def _tier_cost(tier: str, tokens: int) -> float:
    return (tokens / 1000.0) * TIERS[tier].cost_per_1k_tokens


def _tier_latency_ms(tier: str, rng: random.Random) -> float:
    spec = TIERS[tier]
    return rng.uniform(spec.latency_min_s, spec.latency_max_s) * 1000.0


def _p95(xs: list[float]) -> float:
    if not xs:
        return 0.0
    s = sorted(xs)
    return s[min(len(s) - 1, int(round(0.95 * (len(s) - 1))))]


# --------------------------------------------------------------------- modes
def run_baseline(trace: list[str], rng: random.Random) -> dict:
    costs, lats = 0.0, []
    for prompt in trace:
        tokens = estimate_tokens(prompt) + RESPONSE_TOKENS
        costs += _tier_cost("premium", tokens)          # everything to premium
        lats.append(_tier_latency_ms("premium", rng))   # no cache
    return {"cost": costs, "latencies": lats, "hits": 0, "zero_cost": 0}


def run_cachemind(trace: list[str], rng: random.Random) -> dict:
    store = StateStore()
    exact = ExactCache(store)
    tmp_index = tempfile.mktemp(suffix=".index")
    semantic = SemanticCache(store, index_path=tmp_index)

    costs, lats, hits, zero_cost = 0.0, [], 0, 0
    for prompt in trace:
        tokens = estimate_tokens(prompt) + RESPONSE_TOKENS
        if exact.lookup(prompt):
            lats.append(EXACT_HIT_MS); hits += 1; zero_cost += 1
            continue
        if semantic.enabled and semantic.lookup(prompt):
            lats.append(SEMANTIC_HIT_MS); hits += 1; zero_cost += 1
            continue
        tier = difficulty_to_tier(classify_difficulty(prompt))
        costs += _tier_cost(tier, tokens)
        lats.append(_tier_latency_ms(tier, rng))
        exact.store(prompt, f"[{tier}] answer")
        if semantic.enabled:
            semantic.store(prompt, f"[{tier}] answer")
    return {"cost": costs, "latencies": lats, "hits": hits, "zero_cost": zero_cost}


def main() -> None:
    trace = build_trace()
    base = run_baseline(trace, random.Random(1))
    cm = run_cachemind(trace, random.Random(1))

    n = len(trace)
    cost_saved_pct = (base["cost"] - cm["cost"]) / base["cost"] * 100 if base["cost"] else 0
    base_p95, cm_p95 = _p95(base["latencies"]), _p95(cm["latencies"])
    p95_drop_pct = (base_p95 - cm_p95) / base_p95 * 100 if base_p95 else 0

    print("=" * 58)
    print(f"  CacheMind impact — {n} requests, same trace, both modes")
    print("=" * 58)
    print(f"  Cost:      baseline ${base['cost']:.4f}  ->  CacheMind ${cm['cost']:.4f}")
    print(f"  COST SAVED:            {cost_saved_pct:5.1f}%")
    print(f"  p95 latency: baseline {base_p95:7.1f}ms  ->  CacheMind {cm_p95:6.1f}ms")
    print(f"  P95 LATENCY DROP:      {p95_drop_pct:5.1f}%")
    print(f"  Cache hit rate:        {cm['hits'] / n * 100:5.1f}%  ({cm['hits']}/{n})")
    print(f"  Served at ZERO GPU cost: {cm['zero_cost']} requests")
    print(f"  Mean latency: baseline {statistics.mean(base['latencies']):.1f}ms"
          f"  ->  CacheMind {statistics.mean(cm['latencies']):.1f}ms")
    print("=" * 58)


if __name__ == "__main__":
    main()
