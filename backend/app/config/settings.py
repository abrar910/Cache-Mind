"""Central configuration. Every tunable (intervals, thresholds, connection URLs,
tier economics) lives here so behaviour can be changed without touching services."""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="CACHEMIND_", env_file=".env", extra="ignore")

    # --- server ---
    host: str = "0.0.0.0"
    port: int = 8080
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    # --- loop cadence ---
    tick_interval_s: float = 1.0        # synthetic engine steps this often
    broadcast_interval_s: float = 2.0   # WebSocket push cadence (spec: every 2s)

    # --- infrastructure (all optional; graceful in-memory fallback if unset/unreachable) ---
    redis_url: str = "redis://localhost:6379/0"
    use_redis: bool = False
    postgres_url: str = ""              # e.g. postgresql+psycopg://user:pass@localhost/cachemind
    use_postgres: bool = False

    # --- semantic cache ---
    semantic_threshold: float = 0.85
    embed_model: str = "all-MiniLM-L6-v2"
    use_semantic: bool = False          # requires faiss + sentence-transformers (Docker/3.11)

    # --- exact cache ---
    exact_cache_ttl_s: int = 3600

    # --- router / tier economics (illustrative, relative gap is what matters) ---
    tier_cost_per_hr: dict[str, float] = {"Economy": 1.1, "Standard": 3.9, "Premium": 11.4}
    difficulty_economy_max: float = 0.40
    difficulty_standard_max: float = 0.70

    # --- replay ---
    replay_buffer_frames: int = 900     # ~30 min of history at 2s cadence

    # --- gpu fleet ---
    gpu_count: int = 8


settings = Settings()
