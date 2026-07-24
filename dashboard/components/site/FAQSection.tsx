"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

type QA = { q: string; a: string; flow: string[] };

const FAQS: QA[] = [
  { q: "How does Exact Cache differ from Semantic Cache?", a: "Exact Cache returns byte-identical repeats from Redis with an O(1) key lookup — zero model work. Semantic Cache embeds the prompt with MiniLM and searches FAISS for a near-duplicate above a similarity threshold, catching paraphrases the exact cache would miss.", flow: ["Prompt", "Redis exact", "MiniLM + FAISS", "Cache hit"] },
  { q: "Why use MiniLM with FAISS?", a: "MiniLM produces compact 384-dim sentence embeddings fast enough to run on CPU, and FAISS performs approximate nearest-neighbour search over millions of vectors in milliseconds — together they make a semantic lookup far cheaper than a single GPU inference.", flow: ["Prompt", "MiniLM embedding", "FAISS ANN", "Nearest match"] },
  { q: "How does the Cost-Aware Router decide which model to use?", a: "A LightGBM classifier scores each request's difficulty from features like length and structure, then routes it to the smallest tier that can answer accurately — reserving premium GPUs for genuinely hard prompts.", flow: ["Difficulty", "Economy", "Standard", "Premium"] },
  { q: "Can CacheMind integrate with existing OpenAI-compatible APIs?", a: "Yes. CacheMind exposes a standard /v1 OpenAI-compatible endpoint, so existing SDKs, LangChain, LiteLLM and raw REST clients work unchanged — you simply point your base URL at the gateway.", flow: ["OpenAI SDK", "/v1 gateway", "Decision engine", "Backend"] },
  { q: "Is CacheMind replacing GPUs?", a: "No. CacheMind sits in front of your GPU cluster and decides when a GPU is actually needed. Cached and cheaply-routable requests skip inference; everything else still runs on your existing GPUs.", flow: ["Request", "Cache / route", "GPU only if needed"] },
  { q: "How does Predictive Scaling reduce infrastructure costs?", a: "A demand forecaster pre-warms pods just before predicted spikes and scales back down when idle, so you avoid both cold-start latency and paying for idle GPUs during quiet periods.", flow: ["Traffic history", "Forecast", "Pre-warm", "Scale down"] },
  { q: "What monitoring tools does CacheMind support?", a: "Metrics are exported in Prometheus format and visualized in Grafana, with GPU telemetry from NVIDIA DCGM and distributed traces via OpenTelemetry — standard, drop-in observability.", flow: ["Prometheus", "Grafana", "DCGM", "OpenTelemetry"] },
  { q: "Can CacheMind work with Kubernetes deployments?", a: "Yes. The gateway and cache run as standard containers, and the scheduler places inference on Kubernetes-managed GPU pods, draining unhealthy nodes automatically.", flow: ["Gateway pod", "Scheduler", "K8s GPU pods", "Drain unhealthy"] },
  { q: "How are benchmark results generated?", a: "All figures come from a controlled, seeded benchmark harness that replays a fixed request trace through a baseline and through CacheMind under identical tiers — reproducible simulations, not live production claims.", flow: ["Seeded trace", "Baseline", "CacheMind", "Compare"] },
  { q: "Can this architecture scale to enterprise workloads?", a: "The design is horizontally stateless behind a shared state store, so gateways scale out while Redis and FAISS shards absorb cache load — the same coordination logic holds from one pod to a large cluster.", flow: ["Shared state", "Gateway ×N", "Redis / FAISS shards", "Cluster"] },
];

export function FAQSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative z-10 mx-auto max-w-4xl px-6 py-16 lg:px-10 lg:py-24">
      <SectionHeading
        align="center"
        eyebrow="FAQ"
        title={<>Questions engineers <span className="text-gradient">actually ask.</span></>}
        lede="Straight technical answers for judges, ML and infrastructure engineers evaluating CacheMind."
      />

      <div className="mt-14 flex flex-col gap-3">
        {FAQS.map((f, i) => {
          const isOpen = open === i;
          return (
            <Reveal key={f.q} delay={(i % 4) * 0.04}>
              <div className={`overflow-hidden rounded-2xl border backdrop-blur-xl transition-colors duration-300 ${isOpen ? "border-cyan-400/25 bg-cyan-400/[0.03]" : "border-white/10 bg-white/[0.02] hover:border-white/20"}`}>
                <button onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center gap-4 px-5 py-4 text-left sm:px-6">
                  <span className="text-[15.5px] font-semibold text-white sm:text-[16.5px]" style={{ fontFamily: "var(--font-display)" }}>{f.q}</span>
                  <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.3 }} className="ml-auto shrink-0 text-cyan-300">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <div className="px-5 pb-5 sm:px-6">
                        <p className="max-w-2xl text-[14.5px] leading-relaxed text-[#9aa7bd]">{f.a}</p>
                        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-4 flex flex-wrap items-center gap-1.5">
                          {f.flow.map((step, j) => (
                            <span key={step} className="flex items-center gap-1.5">
                              <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-[#c6d0e0]" style={{ fontFamily: "ui-monospace, monospace" }}>{step}</span>
                              {j < f.flow.length - 1 && <span className="text-cyan-400/50">→</span>}
                            </span>
                          ))}
                        </motion.div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
