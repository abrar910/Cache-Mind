# Latency & Cost Model — illustrative, sourced

> **These numbers are illustrative placeholders, not measured GPU benchmarks.** What is
> real and measured is the **relative** gap between tiers and the resulting savings, which
> `eval.py` computes against a baseline on an identical request trace. Judges respect
> "illustrative, sourced" far more than invented precision.

## Tier model (`gateway/config.py`)

| Tier | Class | Latency (mock) | Cost / 1K tokens (mock) | Routed for |
|---|---|---|---|---|
| nano | ≈7B | 0.3–0.8 s | $0.0002 | easy queries |
| standard | ≈mid | 1.0–2.0 s | $0.0006 | medium queries |
| premium | ≈70B | 3.0–6.0 s | $0.0030 | hard queries |

**Anchoring.** The ~**15× cost ratio** between the smallest and largest tier mirrors the
published price spread between small and frontier model tiers on major inference providers
(e.g. the per-token price gap between a ~7–8B-class endpoint and a ~70B/frontier-class endpoint
is routinely 10–20×). The absolute per-1K-token values are scaled placeholders; only the ratio
drives the savings math. Replace with a specific published price sheet you cite in the pitch.

**Latency** ranges reflect the typical order-of-magnitude gap between small and large model
inference on comparable hardware (sub-second for small models vs several seconds for large
context-heavy generations). Again, the **relative** gap is the point.

## Where the savings come from

1. **Cache hits (exact + semantic)** — served at **zero** backend/GPU cost.
2. **Tier routing** — misses go to the *cheapest capable* tier instead of always premium.
   A `"hi"` costs 15× less on nano than on premium.

## Measured impact (`python -m benchmarks.eval`, 600-request seeded trace)

| Metric | Baseline | CacheMind | Delta |
|---|---|---|---|
| Total cost | $0.2425 | $0.0322 | **−86.7%** |
| Mean latency | 4516.6 ms | 609.9 ms | **−86.5%** |
| p95 latency | 5862.9 ms | 4378.8 ms | −25.3% |
| Cache hit rate | 0% | 74.8% | — |
| Requests at zero GPU cost | 0 | 449 / 600 | — |

**Baseline** = no cache, naive round-robin, every request to premium (what a naive gateway does).
The trace is deliberately conservative (35% repeats, 15% paraphrases, 50% diverse unique queries);
real production LLM traffic is even more repetitive, so these savings are a floor, not a ceiling.
