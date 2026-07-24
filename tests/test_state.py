import time

from gateway.state.store import StateStore


def test_record_request_updates_ledger_and_counters():
    s = StateStore()
    saved = s.record_request(
        outcome="miss", tier="nano", actual_cost=0.001, baseline_cost=0.003,
        actual_latency_ms=100, baseline_latency_ms=4500,
    )
    assert saved == 0.002
    assert s.requests_total == 1
    assert s.misses == 1
    assert s.total_cost_usd == 0.001
    assert round(s.total_saved_usd, 6) == 0.002
    assert s.tier_counts["nano"] == 1


def test_hit_rate_and_snapshot_shape():
    s = StateStore()
    s.record_request(outcome="exact", tier=None, actual_cost=0, baseline_cost=0.003,
                     actual_latency_ms=2, baseline_latency_ms=4500)
    s.record_request(outcome="miss", tier="premium", actual_cost=0.003, baseline_cost=0.003,
                     actual_latency_ms=5000, baseline_latency_ms=4500)
    snap = s.snapshot()
    assert snap["version"] == 1
    assert snap["summary"]["cache_hit_rate"] == 0.5
    assert set(snap) >= {"summary", "tiers", "pods", "cache", "forecast", "timeseries"}


def test_affinity_decays_over_time():
    s = StateStore()
    s.set_warm_pod("conv1", "nano-1")
    assert s.affinity("conv1", "nano-1") > 0.9          # fresh
    assert s.affinity("conv1", "nano-2") == 0.0         # different pod
    # simulate age by rewriting the timestamp far in the past
    s.session_pod["conv1"] = ("nano-1", time.time() - 1e6)
    assert s.affinity("conv1", "nano-1") == 0.0         # fully decayed
