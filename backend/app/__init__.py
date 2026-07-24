"""CacheMind Mission Control backend — modular FastAPI service layer.

Powers the Mission Control Live UI. The frontend consumes REST (`/api/*`) and a
WebSocket (`/ws`) and never knows whether telemetry comes from the synthetic engine
today or real NVIDIA DCGM / Prometheus tomorrow — that swap lives entirely in the
service layer.
"""
