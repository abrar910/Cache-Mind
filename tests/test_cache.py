import uuid

from gateway.cache.exact import ExactCache, normalize, prompt_key
from gateway.state.store import StateStore


def test_normalize_collapses_whitespace_and_case():
    assert normalize("  Hello   World  ") == "hello world"
    assert prompt_key("Hello World") == prompt_key("  hello   world ")


def test_exact_cache_miss_then_hit():
    store = StateStore()
    cache = ExactCache(store)
    # unique prompt so the test is hermetic even when the store mirrors to a shared Redis
    base = f"describe widget {uuid.uuid4()}"
    assert cache.lookup(base) is None                  # cold miss
    cache.store(base, "a graphics processor")
    hit = cache.lookup("  " + base.upper() + "  ")     # normalized hit
    assert hit is not None
    assert hit.kind == "exact"
    assert hit.similarity == 1.0
    assert hit.response == "a graphics processor"
