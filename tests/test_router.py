from gateway.config import DIFFICULTY_TO_TIER
from gateway.router import classify_difficulty, difficulty_to_tier, score_pod, select_pod
from gateway.state.store import StateStore


def test_difficulty_maps_to_expected_tier():
    assert difficulty_to_tier("easy") == "nano"
    assert difficulty_to_tier("medium") == "standard"
    assert difficulty_to_tier("hard") == "premium"


def test_classify_returns_valid_labels():
    for prompt in ["hi", "how do i install docker", "prove it converges and derive the bound"]:
        assert classify_difficulty(prompt) in DIFFICULTY_TO_TIER


def _pod(pid, tier, queue=0, risk=0.0, status="healthy"):
    return {"id": pid, "tier": tier, "queue_depth": queue, "failure_risk": risk,
            "status": status, "warm_sessions": 0}


def test_select_pod_avoids_at_risk_pod():
    store = StateStore()
    healthy = _pod("standard-1", "standard", queue=2, risk=0.05)
    at_risk = _pod("standard-2", "standard", queue=0, risk=0.9, status="at_risk")
    store.register_pod(healthy)
    store.register_pod(at_risk)
    # even though the at-risk pod has a shorter queue, high failure_risk sinks its score
    assert score_pod(store, "", healthy) > score_pod(store, "", at_risk)
    assert select_pod(store, [healthy, at_risk], "")["id"] == "standard-1"


def test_warm_pod_honored_when_healthy():
    store = StateStore()
    p1 = _pod("nano-1", "nano", queue=1)
    p2 = _pod("nano-2", "nano", queue=0)
    store.register_pod(p1)
    store.register_pod(p2)
    store.set_warm_pod("conv1", "nano-1")
    # affinity keeps the session on its warm pod despite p2's shorter queue
    assert select_pod(store, [p1, p2], "conv1")["id"] == "nano-1"
