"use client";

import type { ComponentType } from "react";
import type { ModuleKey } from "../lib/types";
import { Overview } from "./Overview";
import { RequestFlow } from "./RequestFlow";
import { SemanticCache } from "./SemanticCache";
import { AiRouter } from "./AiRouter";
import { GpuCluster } from "./GpuCluster";
import { Predictive } from "./Predictive";
import { Scheduler } from "./Scheduler";
import { Kubernetes } from "./Kubernetes";
import { Network } from "./Network";
import { Performance } from "./Performance";
import { CostAnalytics } from "./CostAnalytics";
import { Alerts } from "./Alerts";
import { Insights } from "./Insights";
import { Settings } from "./Settings";

export const REGISTRY: Record<ModuleKey, ComponentType> = {
  overview: Overview,
  "request-flow": RequestFlow,
  "semantic-cache": SemanticCache,
  "ai-router": AiRouter,
  "gpu-cluster": GpuCluster,
  predictive: Predictive,
  scheduler: Scheduler,
  kubernetes: Kubernetes,
  network: Network,
  performance: Performance,
  cost: CostAnalytics,
  alerts: Alerts,
  insights: Insights,
  settings: Settings,
};
