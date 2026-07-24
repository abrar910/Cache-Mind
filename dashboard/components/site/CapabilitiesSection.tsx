"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useRef, useState, type ReactNode } from "react";
import { SectionHeading } from "./SectionHeading";
import { CapabilityScene } from "./CapabilityScenes";

type Cap = { n: string; title: string; spec: string; desc: string; metric: string; metricLabel: string; color: string; icon: ReactNode };

const CAPS: Cap[] = [
  { n: "01", title: "Semantic Intelligence", spec: "MiniLM + FAISS", color: "#22d3ee", icon: <IconSemantic />, desc: "Finds semantically similar requests and serves them before any GPU runs.", metric: "74.8%", metricLabel: "served from cache" },
  { n: "02", title: "Cost-Aware Routing", spec: "difficulty → tier", color: "#a78bfa", icon: <IconRouter />, desc: "Routes each request to the cheapest GPU tier that can answer it accurately.", metric: "94.2%", metricLabel: "routing accuracy" },
  { n: "03", title: "Predictive Scaling", spec: "demand forecast", color: "#22d3ee", icon: <IconScaling />, desc: "Forecasts demand and pre-warms capacity before the spike arrives.", metric: "~0", metricLabel: "cold starts" },
  { n: "04", title: "Failure-Aware Scheduling", spec: "GPU health", color: "#a78bfa", icon: <IconFailure />, desc: "Predicts unhealthy GPUs and drains traffic off them before they fail.", metric: "0.92", metricLabel: "failure recall" },
  { n: "05", title: "Mission Control", spec: "live control plane", color: "#22d3ee", icon: <IconDash />, desc: "GPU, cache, latency and cost — one real-time control plane.", metric: "1s", metricLabel: "live refresh" },
];

export function CapabilitiesSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.max(0, Math.min(CAPS.length - 1, Math.floor(v * CAPS.length))));
  });

  const goTo = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const wrapperTop = el.getBoundingClientRect().top + window.scrollY;
    const scrollable = el.offsetHeight - window.innerHeight; // the pinned travel distance
    const progress = (i + 0.5) / CAPS.length; // aim for the centre of the step's band
    window.scrollTo({ top: wrapperTop + progress * scrollable, behavior: "smooth" });
  };

  const cap = CAPS[active];

  return (
    <section id="core-intelligence" className="relative z-10 -mt-10 pb-14 lg:-mt-16 lg:pb-20">
      <div className="pointer-events-none absolute left-1/2 top-24 -z-10 h-80 w-[680px] -translate-x-1/2 rounded-full opacity-45 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.1), rgba(167,139,250,0.07) 55%, transparent 75%)" }} />

      <div className="mx-auto max-w-7xl px-6 pt-4 lg:px-10 lg:pt-8">
        <SectionHeading
          align="center"
          eyebrow="CORE INTELLIGENCE"
          title={<>Five systems. <br className="hidden sm:block" /><span className="text-gradient">One control plane.</span></>}
          lede="Five subsystems sharing one intelligence layer — scroll through each, and watch the platform reconfigure itself live."
        />
      </div>

      {/* tall wrapper drives the scroll; the stage inside stays pinned for the whole section */}
      <div ref={ref} className="relative mx-auto max-w-7xl px-6 lg:px-10" style={{ height: reduce ? "auto" : `${CAPS.length * 100}vh` }}>
        <div className={reduce ? "mt-10" : "sticky top-0 flex h-screen items-center"}>
          <div className="grid w-full items-center gap-8 lg:grid-cols-2 lg:gap-16">
            {/* left · always-visible visualization */}
            <div className="relative h-[42vh] overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.02] backdrop-blur-xl lg:h-[62vh]">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              <div className="absolute left-5 top-4 z-10 flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-400" />
                </span>
                <span className="text-[11px] tracking-[0.16em] text-[#8a97ad]" style={{ fontFamily: "var(--font-display)" }}>ACTIVE SUBSYSTEM</span>
              </div>
              <div className="absolute right-5 top-4 z-10 text-[11px] font-semibold" style={{ fontFamily: "var(--font-display)", color: cap.color }}>{cap.n} / 05</div>
              <div className="pointer-events-none absolute inset-0 opacity-60 transition-colors duration-500" style={{ background: `radial-gradient(circle at 50% 55%, ${cap.color}1f, transparent 65%)` }} />
              <CapabilityScene active={active} />
              <div className="absolute bottom-4 left-5 z-10 text-[13px] font-semibold text-white" style={{ fontFamily: "var(--font-display)" }}>{cap.title}</div>
            </div>

            {/* right · exactly one capability at a time */}
            <div className="relative">
              {/* step rail — each segment is tappable (bigger hit area) and jumps to its step */}
              <div className="mb-8 flex items-stretch gap-3">
                {CAPS.map((c, i) => {
                  const on = active === i;
                  return (
                    <button
                      key={c.n}
                      onClick={() => goTo(i)}
                      aria-label={`Go to ${c.title}`}
                      aria-current={on}
                      className="group flex-1 cursor-pointer py-1.5 text-left"
                    >
                      <div className="mb-2">
                        <span className="text-[11px] font-semibold tabular-nums transition-colors duration-300" style={{ fontFamily: "var(--font-display)", color: on ? c.color : active > i ? "#8a97ad" : "#4f5c72" }}>{c.n}</span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-white/10 transition-colors group-hover:bg-white/20">
                        <motion.span className="block h-full rounded-full" style={{ background: c.color }} animate={{ width: on ? "100%" : active > i ? "100%" : "0%", opacity: on ? 1 : active > i ? 0.4 : 0 }} transition={{ duration: 0.4 }} />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="relative min-h-[300px] lg:min-h-[360px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={cap.n}
                    initial={reduce ? false : { opacity: 0, y: 24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={reduce ? undefined : { opacity: 0, y: -24, filter: "blur(6px)" }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* big step number */}
                    <div className="flex items-baseline gap-4">
                      <span className="text-[clamp(3rem,6vw,5rem)] font-semibold leading-none tabular-nums text-transparent" style={{ fontFamily: "var(--font-display)", WebkitTextStroke: `1px ${cap.color}66` }}>{cap.n}</span>
                      <span className="grid h-12 w-12 place-items-center rounded-xl" style={{ background: `${cap.color}22`, color: cap.color, boxShadow: `inset 0 0 0 1px ${cap.color}44` }}>{cap.icon}</span>
                    </div>

                    <h3 className="mt-6 text-[clamp(1.7rem,3vw,2.4rem)] font-semibold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{cap.title}</h3>
                    <div className="mt-1.5 text-[13px] uppercase tracking-[0.16em] text-[#8a97ad]">{cap.spec}</div>

                    <p className="mt-5 max-w-md text-[16.5px] leading-relaxed text-[#9aa7bd]">{cap.desc}</p>

                    {/* one key metric + animated indicator */}
                    <div className="mt-8 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
                      <div className="text-[clamp(1.6rem,2.4vw,2rem)] font-semibold tabular-nums leading-none" style={{ fontFamily: "var(--font-display)", color: cap.color }}>{cap.metric}</div>
                      <div className="text-[13px] text-[#8a97ad]">{cap.metricLabel}</div>
                      <div className="ml-auto flex items-center gap-1.5">
                        {[0, 1, 2].map((k) => (
                          <motion.span key={k} className="h-4 w-1 rounded-full" style={{ background: cap.color }}
                            animate={reduce ? undefined : { scaleY: [0.5, 1, 0.5], opacity: [0.4, 1, 0.4] }}
                            transition={{ duration: 1.1, repeat: Infinity, delay: k * 0.18 }} />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── icons ── */
function s(children: ReactNode) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
function IconSemantic() { return s(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>); }
function IconRouter() { return s(<><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M6 8.5v3c0 1 .8 2 2 2h8c1.2 0 2-1 2-2v-3M12 13.5v2" /></>); }
function IconScaling() { return s(<><path d="M3 17l5-6 4 3 6-8" /><path d="M18 6h3v3" /></>); }
function IconFailure() { return s(<><path d="M12 3l9 16H3z" /><path d="M12 10v4M12 17h.01" /></>); }
function IconDash() { return s(<><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></>); }
