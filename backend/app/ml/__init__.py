"""ML models for CacheMind.

Placeholder for the trained artifacts that replace heuristics in the service layer:
  * difficulty classifier (LightGBM) → swap into ``services/router.classify_difficulty``
  * failure predictor (LightGBM)     → swap into the GPU risk state machine
  * MiniLM embeddings                → used by ``services/semantic_cache``

The existing trained models live in the repo's top-level ``ml/`` (router.pkl, failure.pkl);
load them here when running the Docker/3.11 image.
"""
