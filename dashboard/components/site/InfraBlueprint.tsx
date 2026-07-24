"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";
const LED: Record<string, string> = { green: "#34d399", cyan: "#22d3ee", blue: "#38bdf8", amber: "#fbbf24", red: "#f87171", purple: "#a78bfa" };

const TIP: Record<string, string> = {
  web: "Browser client using the OpenAI-compatible REST API.",
  mobile: "Mobile app calling the same /v1 endpoint.",
  openai: "Drop-in OpenAI SDK — no code changes.",
  langchain: "LangChain via its OpenAI-compatible provider.",
  litellm: "LiteLLM proxy routing traffic to CacheMind.",
  rest: "Raw REST clients and internal services.",
  gateway: "FastAPI async gateway — auth, rate-limiting, logging and monitoring hooks.",
  redis: "Stores exact cache, shared cluster state and session metadata.",
  minilm: "Generates sentence embeddings for semantic matching.",
  faiss: "Nearest-neighbour vector search over cached prompts.",
  router: "Predicts difficulty and routes to the cheapest capable tier.",
  scaling: "Forecasts demand and pre-warms capacity before spikes.",
  failure: "Predicts unhealthy GPUs before requests are assigned.",
  scheduler: "Places each request on the healthiest available GPU.",
  state: "Single source of truth — every subsystem reads and writes here, never each other.",
  prometheus: "Scrapes and stores real-time cluster metrics.",
  k8s: "Schedules and manages GPU pods across the cluster.",
  dcgm: "NVIDIA GPU telemetry — temperature, power, memory, utilization.",
  gpu: "Tiered GPU pods — reached only on a cache miss.",
  models: "Llama · Qwen · Gemma · Mistral served on the cluster.",
};

const CLIENTS = [
  { k: "web", label: "Web App" }, { k: "mobile", label: "Mobile App" }, { k: "openai", label: "OpenAI SDK" },
  { k: "langchain", label: "LangChain" }, { k: "litellm", label: "LiteLLM" }, { k: "rest", label: "REST API" },
];
const CLIENT_KEYS = CLIENTS.map((c) => c.k);

const SUBS = [
  { k: "redis", label: "Redis", sub: "Exact Cache", led: "cyan" },
  { k: "minilm", label: "MiniLM", sub: "Embeddings", led: "blue" },
  { k: "faiss", label: "FAISS", sub: "Semantic Cache", led: "purple" },
  { k: "router", label: "Cost-Aware Router", sub: "difficulty → tier", led: "cyan" },
  { k: "scaling", label: "Predictive Scaling", sub: "demand forecast", led: "cyan" },
  { k: "failure", label: "Failure Predictor", sub: "risk score", led: "amber" },
  { k: "scheduler", label: "Smart Scheduler", sub: "GPU placement", led: "cyan" },
];

type Step = { keys: string[]; label: string; layer: number };
type Scenario = { steps: Step[]; outcome: string; tone: string };
const CLIENT = "__CLIENT__";
const SCENARIOS: Scenario[] = [
  { tone: "#34d399", outcome: "EXACT CACHE HIT · GPU skipped", steps: [
    { keys: [CLIENT], label: "request in", layer: 1 }, { keys: ["gateway"], label: "gateway · auth + rate-limit", layer: 2 }, { keys: ["redis"], label: "exact cache lookup", layer: 3 },
  ] },
  { tone: "#22d3ee", outcome: "SERVED BY GPU · Redis updated", steps: [
    { keys: [CLIENT], label: "request in", layer: 1 }, { keys: ["gateway"], label: "gateway", layer: 2 }, { keys: ["router"], label: "cost routing", layer: 3 },
    { keys: ["scheduler"], label: "scheduling", layer: 3 }, { keys: ["k8s"], label: "kubernetes", layer: 4 }, { keys: ["gpu"], label: "GPU inference", layer: 4 },
    { keys: ["models"], label: "LLM response", layer: 4 }, { keys: ["redis"], label: "update cache + state", layer: 3 },
  ] },
  { tone: "#a78bfa", outcome: "SEMANTIC HIT · 94% match", steps: [
    { keys: [CLIENT], label: "request in", layer: 1 }, { keys: ["gateway"], label: "gateway", layer: 2 }, { keys: ["minilm"], label: "embedding", layer: 3 },
    { keys: ["faiss"], label: "vector search", layer: 3 }, { keys: ["state"], label: "similarity found", layer: 3 },
  ] },
  { tone: "#22d3ee", outcome: "SERVED BY GPU · Redis updated", steps: [
    { keys: [CLIENT], label: "request in", layer: 1 }, { keys: ["gateway"], label: "gateway", layer: 2 }, { keys: ["router"], label: "cost routing", layer: 3 },
    { keys: ["scheduler"], label: "scheduling", layer: 3 }, { keys: ["k8s"], label: "kubernetes", layer: 4 }, { keys: ["gpu"], label: "GPU inference", layer: 4 },
    { keys: ["models"], label: "LLM response", layer: 4 }, { keys: ["redis"], label: "update cache + state", layer: 3 },
  ] },
];

export function InfraBlueprint() {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<string | null>(null);
  const [flow, setFlow] = useState({ sc: 0, si: 0, done: false, client: "openai" });
  const [tel, setTel] = useState({ lat: 12, cache: 94, queue: 3, gpu: 72, rps: 1180, gpus: 8 });
  const [health, setHealth] = useState(["green", "green", "green", "amber", "green", "green"]);
  const clientRef = useRef("openai");

  // scenario flow engine
  useEffect(() => {
    if (reduce) { setFlow({ sc: 1, si: 7, done: true, client: "openai" }); return; }
    let sc = 0, si = 0;
    let t: ReturnType<typeof setTimeout>;
    const run = () => {
      if (si === 0) clientRef.current = CLIENT_KEYS[Math.floor(Math.random() * CLIENT_KEYS.length)];
      const steps = SCENARIOS[sc].steps;
      if (si < steps.length - 1) {
        setFlow({ sc, si, done: false, client: clientRef.current });
        si++; t = setTimeout(run, 820);
      } else {
        setFlow({ sc, si, done: true, client: clientRef.current });
        t = setTimeout(() => { sc = (sc + 1) % SCENARIOS.length; si = 0; run(); }, 1800);
      }
    };
    run();
    return () => clearTimeout(t);
  }, [reduce]);

  // telemetry
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => {
      setTel((p) => ({
        lat: Math.max(7, Math.min(24, p.lat + Math.round((Math.random() - 0.5) * 4))),
        cache: Math.max(82, Math.min(96, +(p.cache + (Math.random() - 0.5) * 1.5).toFixed(0))),
        queue: Math.max(0, Math.min(9, p.queue + (Math.random() > 0.5 ? 1 : -1))),
        gpu: Math.max(40, Math.min(93, p.gpu + Math.round((Math.random() - 0.5) * 8))),
        rps: Math.max(800, Math.min(1600, p.rps + Math.round((Math.random() - 0.5) * 90))),
        gpus: Math.max(6, Math.min(12, p.gpus + (Math.random() > 0.7 ? (Math.random() > 0.5 ? 1 : -1) : 0))),
      }));
      setHealth((h) => h.map((s) => (Math.random() > 0.9 ? (s === "green" ? "amber" : "green") : s)));
    }, 1500);
    return () => clearInterval(id);
  }, [reduce]);

  const step = SCENARIOS[flow.sc].steps[flow.si];
  const activeKeys = step.keys.map((k) => (k === CLIENT ? flow.client : k));
  const flowLayer = step.layer;
  const tone = SCENARIOS[flow.sc].tone;
  const isActive = (k: string) => activeKeys.includes(k);

  return (
    <div className="relative overflow-visible rounded-3xl border border-white/10 bg-[#070b12]/85 p-4 sm:p-6 lg:p-8">
      {/* blueprint grid + soft glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
        <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(90,140,200,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(90,140,200,0.06) 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
        <div className="absolute inset-x-0 top-0 h-48" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgba(34,211,238,0.08), transparent 70%)" }} />
      </div>

      {/* telemetry + flow status */}
      <div className="relative mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tele label="latency" value={`${tel.lat} ms`} />
          <Tele label="cache" value={`${tel.cache}%`} />
          <Tele label="queue" value={`${tel.queue}`} />
          <Tele label="gpu" value={`${tel.gpu}%`} />
          <Tele label="req/s" value={tel.rps.toLocaleString()} />
          <Tele label="gpus" value={`${tel.gpus}`} />
        </div>
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5" style={{ fontFamily: MONO }}>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: tone, boxShadow: `0 0 8px ${tone}` }} />
          {flow.done ? (
            <span className="text-[11.5px] font-semibold" style={{ color: tone }}>{SCENARIOS[flow.sc].outcome}</span>
          ) : (
            <span className="text-[11.5px] text-[#9fb0c6]">req · <span className="text-white">{step.label}</span></span>
          )}
        </div>
      </div>

      {/* ── Layer 01 · Clients ── */}
      <Layer idx="01" name="CLIENTS" hint="OpenAI-compatible">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {CLIENTS.map((c) => <Block key={c.k} k={c.k} label={c.label} led="blue" active={isActive(c.k)} tone={tone} hover={hover} setHover={setHover} tipBelow />)}
        </div>
      </Layer>

      <Connector energized={flowLayer >= 2} tone={tone} />

      {/* ── Layer 02 · Gateway ── */}
      <Layer idx="02" name="CACHEMIND GATEWAY" hint="FastAPI · async">
        <Block k="gateway" label="FastAPI Gateway" sub="async · /v1" led="cyan" active={isActive("gateway")} tone={tone} hover={hover} setHover={setHover} wide>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["Authentication", "Rate Limiting", "Logging", "Monitoring Hooks"].map((f) => (
              <span key={f} className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-[#9fb0c6]" style={{ fontFamily: MONO }}>{f}</span>
            ))}
          </div>
        </Block>
      </Layer>

      <Connector energized={flowLayer >= 3} tone={tone} />

      {/* ── Layer 03 · Intelligence Layer ── */}
      <Layer idx="03" name="CACHEMIND INTELLIGENCE LAYER" hint="shared-state coordination" featured>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 lg:grid-cols-7">
          {SUBS.map((s) => <Block key={s.k} k={s.k} label={s.label} sub={s.sub} led={s.led} active={isActive(s.k)} tone={tone} hover={hover} setHover={setHover} />)}
        </div>
        {/* bus down to shared state */}
        <div className="my-3 flex items-center justify-center gap-2 text-[10.5px] tracking-wide" style={{ fontFamily: MONO, color: "#5f7085" }}>
          <span className="h-px w-8 bg-white/15" />↓ reads · writes ↓<span className="h-px w-8 bg-white/15" />
        </div>
        <StateBar active={isActive("state")} tone={tone} hover={hover} setHover={setHover} />
      </Layer>

      <Connector energized={flowLayer >= 4} tone={tone} arrowLabel="on cache miss only" />

      {/* ── Layer 04 · Infrastructure ── */}
      <Layer idx="04" name="INFRASTRUCTURE" hint="Kubernetes · GPUs">
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          <Block k="prometheus" label="Prometheus" sub="metrics" led="amber" active={isActive("prometheus")} tone={tone} hover={hover} setHover={setHover} />
          <Block k="k8s" label="Kubernetes" sub="pod orchestration" led="blue" active={isActive("k8s")} tone={tone} hover={hover} setHover={setHover} />
          <Block k="dcgm" label="NVIDIA DCGM" sub="GPU telemetry" led="green" active={isActive("dcgm")} tone={tone} hover={hover} setHover={setHover} />
          <Block k="gpu" label="GPU Cluster" sub={`${tel.gpus} active · ${tel.gpu}%`} led="green" active={isActive("gpu")} tone={tone} hover={hover} setHover={setHover}>
            <div className="mt-2 flex gap-1">
              {health.map((s, i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: LED[s], opacity: 0.85 }} />)}
            </div>
          </Block>
        </div>
        <div className="mt-2.5">
          <Block k="models" label="Inference Models" sub="Llama · Qwen · Gemma · Mistral" led="purple" active={isActive("models")} tone={tone} hover={hover} setHover={setHover} wide />
        </div>
      </Layer>
    </div>
  );
}

/* ── pieces ── */
function Tele({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5" style={{ fontFamily: MONO }}>
      <div className="text-[9px] tracking-[0.14em] text-[#5f7085]">{label.toUpperCase()}</div>
      <div className="text-[13px] font-semibold tabular-nums text-[#67e8f9]">{value}</div>
    </div>
  );
}

function Layer({ idx, name, hint, featured, children }: { idx: string; name: string; hint: string; featured?: boolean; children: ReactNode }) {
  return (
    <div className={`relative rounded-2xl border p-3.5 sm:p-4 ${featured ? "border-cyan-400/25 bg-cyan-400/[0.03]" : "border-white/10 bg-white/[0.015]"}`}>
      <div className="mb-3 flex items-center gap-3">
        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#8fa2ba]" style={{ fontFamily: MONO }}>LAYER {idx}</span>
        <span className="text-[12.5px] font-semibold tracking-wide text-white" style={{ fontFamily: MONO }}>{name}</span>
        <span className="ml-auto hidden text-[10.5px] tracking-wide text-[#5f7085] sm:block" style={{ fontFamily: MONO }}>{hint}</span>
      </div>
      {children}
    </div>
  );
}

function Connector({ energized, tone, arrowLabel }: { energized: boolean; tone: string; arrowLabel?: string }) {
  return (
    <div className="relative flex h-9 items-center justify-center">
      <div className="relative h-full w-px overflow-hidden bg-white/10">
        <motion.div className="absolute inset-x-0 top-0 h-4" style={{ background: `linear-gradient(to bottom, ${tone}, transparent)` }} animate={{ y: energized ? ["-16px", "36px"] : "-16px", opacity: energized ? 1 : 0 }} transition={{ duration: 0.9, repeat: energized ? Infinity : 0, ease: "linear" }} />
      </div>
      <svg width="11" height="7" viewBox="0 0 11 7" className="absolute -bottom-0.5" style={{ color: energized ? tone : "rgba(255,255,255,0.25)" }}><path d="M1 1l4.5 4.5L10 1" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {arrowLabel && <span className="absolute left-1/2 ml-3 translate-x-2 text-[9.5px] tracking-wide text-[#5f7085]" style={{ fontFamily: MONO }}>{arrowLabel}</span>}
    </div>
  );
}

function StateBar({ active, tone, hover, setHover }: { active: boolean; tone: string; hover: string | null; setHover: (k: string | null) => void }) {
  const on = hover === "state";
  return (
    <div className="relative" onMouseEnter={() => setHover("state")} onMouseLeave={() => setHover(hover === "state" ? null : hover)} onFocus={() => setHover("state")} onBlur={() => setHover(null)} tabIndex={0}>
      <div className="flex items-center justify-center gap-3 rounded-xl border px-4 py-3 transition-colors"
        style={{ borderColor: active ? tone : on ? "rgba(34,211,238,0.5)" : "rgba(34,211,238,0.28)", background: active ? `${tone}14` : "rgba(34,211,238,0.05)", boxShadow: active ? `0 0 26px ${tone}33` : "none" }}>
        <span className="h-2 w-2 rounded-full" style={{ background: "#22d3ee", boxShadow: "0 0 8px #22d3ee" }} />
        <span className="text-[12.5px] font-semibold tracking-[0.12em] text-white" style={{ fontFamily: MONO }}>SHARED CLUSTER STATE</span>
        <span className="hidden text-[10.5px] text-[#7c8ea6] sm:inline" style={{ fontFamily: MONO }}>· single source of truth</span>
      </div>
      {on && <Tooltip k="state" />}
    </div>
  );
}

function Block({ k, label, sub, led = "cyan", active, tone, hover, setHover, wide, tipBelow, children }: {
  k: string; label: string; sub?: string; led?: string; active: boolean; tone: string; hover: string | null; setHover: (k: string | null) => void; wide?: boolean; tipBelow?: boolean; children?: ReactNode;
}) {
  const on = hover === k;
  const c = LED[led] ?? LED.cyan;
  return (
    <div className={`relative ${wide ? "w-full" : ""}`} onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(hover === k ? null : hover)} onFocus={() => setHover(k)} onBlur={() => setHover(null)} tabIndex={0}>
      <div className="rounded-xl border px-3 py-2.5 transition-all duration-200"
        style={{
          borderColor: active ? tone : on ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.12)",
          background: active ? `${tone}12` : "rgba(255,255,255,0.028)",
          boxShadow: active ? `0 0 24px ${tone}33` : "none",
        }}>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: active ? tone : c, boxShadow: active ? `0 0 8px ${tone}` : `0 0 5px ${c}77` }} />
          <span className="truncate text-[12.5px] font-semibold text-white" style={{ fontFamily: MONO }}>{label}</span>
        </div>
        {sub && <div className="mt-0.5 truncate text-[10.5px] text-[#7c8ea6]" style={{ fontFamily: MONO }}>{sub}</div>}
        {children}
      </div>
      {on && <Tooltip k={k} below={tipBelow} />}
    </div>
  );
}

function Tooltip({ k, below }: { k: string; below?: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute left-1/2 z-40 w-[220px] -translate-x-1/2 rounded-xl border border-cyan-400/25 bg-[#080d15]/95 px-3.5 py-3 backdrop-blur-xl ${below ? "top-full mt-2" : "bottom-full mb-2"}`}
      style={{ boxShadow: "0 14px 40px rgba(0,0,0,0.55)" }}
    >
      <div className="mb-1 text-[11.5px] font-semibold text-cyan-300" style={{ fontFamily: MONO }}>{k === "state" ? "SHARED CLUSTER STATE" : k.toUpperCase()}</div>
      <div className="text-[12px] leading-relaxed text-[#c6d0e0]">{TIP[k]}</div>
    </div>
  );
}
