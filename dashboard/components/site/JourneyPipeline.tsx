"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";

/* fixed design space — the container holds this aspect so the SVG (px) and the
 * DOM node overlay (%) scale together and stay aligned. 3×3 boustrophedon snake. */
const W = 780;
const H = 720;

type Node = { n: string; label: string; sub: string; desc: string; x: number; y: number; icon: ReactNode };

const NODES: Node[] = [
  { n: "01", label: "Incoming Request", sub: "prompt enters CacheMind", x: 150, y: 130, icon: <IconIn />, desc: "A user submits a prompt. It enters CacheMind first — never straight to a GPU." },
  { n: "02", label: "Exact Cache", sub: "byte-exact match", x: 390, y: 130, icon: <IconExact />, desc: "If a byte-identical request was already answered, the stored response returns instantly. Otherwise, continue." },
  { n: "03", label: "Semantic Cache", sub: "MiniLM + FAISS", x: 630, y: 130, icon: <IconSemantic />, desc: "MiniLM embeddings are compared inside the FAISS index to detect semantically similar requests before using GPU resources." },
  { n: "04", label: "Cost-Aware Router", sub: "difficulty → tier", x: 630, y: 360, icon: <IconRouter />, desc: "Estimates request complexity and chooses the lowest-cost model capable of answering accurately." },
  { n: "05", label: "Cluster Health", sub: "util · queue · health", x: 390, y: 360, icon: <IconHealth />, desc: "Reads live GPU utilization, queue depth, node health and available capacity across the cluster." },
  { n: "06", label: "Predictive Engine", sub: "forecast load", x: 150, y: 360, icon: <IconPredict />, desc: "Forecasts near-term load and steers requests away from GPUs likely to fail." },
  { n: "07", label: "Smart Scheduler", sub: "optimal GPU", x: 150, y: 590, icon: <IconScheduler />, desc: "Assigns the request to the healthiest, least-congested GPU available." },
  { n: "08", label: "Inference", sub: "GPU executes", x: 390, y: 590, icon: <IconInference />, desc: "The chosen GPU runs the request — only now, and only because nothing cheaper could answer it." },
  { n: "09", label: "Response Returned", sub: "cache + shared state", x: 630, y: 590, icon: <IconResponse />, desc: "The result is written back into the cache and shared state — so future requests get cheaper." },
];

const LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
];

type Mode = { key: string; seq: number[]; color: string; tone: string; outcome: string };
const FULL: Mode = { key: "full", seq: [0, 1, 2, 3, 4, 5, 6, 7, 8], color: "#22d3ee", tone: "#a78bfa", outcome: "Executed on the cheapest capable GPU" };
const EXACT: Mode = { key: "exact", seq: [0, 1, 8], color: "#34d399", tone: "#34d399", outcome: "Exact cache hit · GPU skipped" };
const SEMANTIC: Mode = { key: "semantic", seq: [0, 1, 2, 8], color: "#34d399", tone: "#34d399", outcome: "94% similarity · served from cache" };
const ORDER: Mode[] = [FULL, EXACT, FULL, SEMANTIC];

const pct = (v: number, t: number) => `${(v / t) * 100}%`;

export function JourneyPipeline() {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const [st, setSt] = useState({ mi: 0, si: 0 });

  useEffect(() => {
    if (reduce) {
      setSt({ mi: 0, si: FULL.seq.length - 1 });
      return;
    }
    let mi = 0;
    let si = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setSt({ mi, si });
      const seq = ORDER[mi].seq;
      if (si < seq.length - 1) {
        si += 1;
        timer = setTimeout(tick, 850);
      } else {
        timer = setTimeout(() => {
          mi = (mi + 1) % ORDER.length;
          si = 0;
          tick();
        }, 1600);
      }
    };
    tick();
    return () => clearTimeout(timer);
  }, [reduce]);

  const mode = ORDER[st.mi];
  const active = mode.seq[st.si];
  const prev = st.si > 0 ? mode.seq[st.si - 1] : null;
  const done = st.si === mode.seq.length - 1;
  const activeLink = prev !== null && active === prev + 1 ? prev : -1;

  return (
    <div className="relative mx-auto w-full max-w-[860px]" aria-label="Animated request lifecycle through CacheMind">
      <div className="pointer-events-none absolute inset-0 -z-10 blur-3xl" style={{ background: "radial-gradient(circle at 50% 45%, rgba(34,211,238,0.13), transparent 60%)" }} />

      <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" style={{ overflow: "visible" }} aria-hidden>
          {/* base connectors */}
          {LINKS.map(([a, b], i) => {
            const on = i === activeLink;
            return (
              <line
                key={i}
                x1={NODES[a].x} y1={NODES[a].y} x2={NODES[b].x} y2={NODES[b].y}
                stroke={on ? mode.color : "rgba(125,175,235,0.18)"}
                strokeWidth={on ? 2.4 : 1.4}
                strokeDasharray="4 6"
                style={!reduce ? { animation: "dash-flow 2.4s linear infinite" } : undefined}
              />
            );
          })}

          {/* the request particle */}
          {!reduce && (
            <>
              <motion.circle
                r="9" fill={mode.color} opacity="0.35"
                animate={{ cx: NODES[active].x, cy: NODES[active].y }}
                transition={{ duration: 0.7, ease: [0.5, 0, 0.2, 1] }}
              />
              <motion.circle
                r="4" fill="#ffffff"
                animate={{ cx: NODES[active].x, cy: NODES[active].y }}
                transition={{ duration: 0.7, ease: [0.5, 0, 0.2, 1] }}
              />
            </>
          )}
        </svg>

        {/* DOM node overlay */}
        <div className="absolute inset-0">
          {NODES.map((nd, i) => {
            const isActive = active === i;
            return (
              <div
                key={nd.n}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: pct(nd.x, W), top: pct(nd.y, H) }}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover((h) => (h === i ? null : h))}
                onFocus={() => setHover(i)}
                onBlur={() => setHover((h) => (h === i ? null : h))}
                tabIndex={0}
              >
                {isActive && !reduce && (
                  <motion.span
                    className="pointer-events-none absolute inset-0 rounded-2xl"
                    style={{ boxShadow: `0 0 0 1px ${mode.color}` }}
                    initial={{ opacity: 0.7, scale: 0.98 }}
                    animate={{ opacity: 0, scale: 1.14 }}
                    transition={{ duration: 1, repeat: Infinity }}
                  />
                )}
                <motion.div
                  animate={{ scale: isActive ? 1.05 : 1 }}
                  transition={{ duration: 0.4 }}
                  className="flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 backdrop-blur-xl transition-colors duration-300"
                  style={{
                    borderColor: isActive ? mode.color : hover === i ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.10)",
                    background: isActive ? "rgba(34,211,238,0.07)" : "rgba(255,255,255,0.03)",
                    boxShadow: isActive ? `0 0 30px ${mode.color}33` : "0 8px 24px rgba(0,0,0,0.32)",
                  }}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg" style={{ background: `linear-gradient(145deg, ${mode.color}26, ${mode.color}0c)`, color: isActive ? "#ffffff" : "#22d3ee" }}>
                    {nd.icon}
                  </span>
                  <div className="min-w-0 whitespace-nowrap pr-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold tabular-nums text-[#5b6a80]" style={{ fontFamily: "var(--font-display)" }}>{nd.n}</span>
                      <span className="text-[12.5px] font-semibold leading-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{nd.label}</span>
                    </div>
                    <div className="text-[10.5px] text-[#8a97ad]">{nd.sub}</div>
                  </div>
                </motion.div>
              </div>
            );
          })}

          {/* outcome chip at the response node */}
          {done && (
            <motion.div
              key={mode.key + st.mi}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[11.5px] font-medium backdrop-blur-xl"
              style={{
                left: pct(NODES[8].x, W),
                top: pct(NODES[8].y + 58, H),
                borderColor: `${mode.tone}55`,
                background: `${mode.tone}18`,
                color: mode.tone === "#34d399" ? "#6ee7b7" : "#c4b5fd",
              }}
            >
              → {mode.outcome}
            </motion.div>
          )}

          {/* hover explanation card */}
          {hover !== null && (
            <motion.div
              key={`card-${hover}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-none absolute z-20 w-[236px] -translate-x-1/2 rounded-xl border border-cyan-400/25 bg-[#080b12]/92 px-4 py-3 backdrop-blur-xl"
              style={{
                left: pct(Math.min(Math.max(NODES[hover].x, 130), W - 130), W),
                top: NODES[hover].y < 250 ? pct(NODES[hover].y + 46, H) : pct(NODES[hover].y - 118, H),
                boxShadow: "0 14px 44px rgba(0,0,0,0.5)",
              }}
            >
              <div className="mb-1 flex items-center gap-1.5">
                <span className="text-[10px] font-semibold tabular-nums text-[#5b6a80]" style={{ fontFamily: "var(--font-display)" }}>{NODES[hover].n}</span>
                <span className="text-[12.5px] font-semibold text-cyan-300" style={{ fontFamily: "var(--font-display)" }}>{NODES[hover].label}</span>
              </div>
              <div className="text-[12.5px] leading-relaxed text-[#c6d0e0]">{NODES[hover].desc}</div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── icons ── */
function s(children: ReactNode) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
function IconIn() { return s(<><path d="M4 12h13M11 6l6 6-6 6" /><path d="M20 4v16" /></>); }
function IconExact() { return s(<><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 12h8M12 8v8" /></>); }
function IconSemantic() { return s(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>); }
function IconRouter() { return s(<><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M6 8.5v3c0 1 .8 2 2 2h8c1.2 0 2-1 2-2v-3M12 13.5v2" /></>); }
function IconHealth() { return s(<><path d="M3 12h4l2 5 4-12 2 7h6" /></>); }
function IconPredict() { return s(<><path d="M3 17l5-6 4 3 6-8" /><path d="M18 6h3v3" /></>); }
function IconScheduler() { return s(<><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M3 9h18M8 3v4M16 3v4M9 14l2 2 4-4" /></>); }
function IconInference() { return s(<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>); }
function IconResponse() { return s(<><path d="M20 12H7M13 6l-6 6 6 6" /><path d="M4 4v16" /></>); }
