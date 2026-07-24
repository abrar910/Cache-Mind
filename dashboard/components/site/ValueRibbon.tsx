// Dual value-keyword ribbon between Hero and Problem — words, not logos.
// Top row = what CacheMind does · bottom row = the outcomes it delivers.
// Pure CSS transform marquee (GPU-composited), transparent, edge-faded, hover-pause.

const CAPS = [
  "Semantic caching", "Exact caching", "Cost-aware routing", "Predictive scaling",
  "Failure-aware scheduling", "Shared cluster state", "One intelligent decision", "CPU-only, GPU-smart",
];

const OUTCOMES: { stat: string; label: string }[] = [
  { stat: "−86%", label: "GPU cost" },
  { stat: "94%", label: "routing accuracy" },
  { stat: "74%", label: "cache hit ratio" },
  { stat: "<20ms", label: "cache latency" },
  { stat: "0", label: "GPUs to demo" },
  { stat: "1", label: "shared decision loop" },
  { stat: "100%", label: "OpenAI-compatible" },
];

const KF = `
@keyframes vr-scroll { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
.vr-track { display:flex; width:max-content; will-change:transform; animation: vr-scroll var(--vr-dur) linear infinite; }
.vr-track.rev { animation-direction: reverse; }
.vr-mask:hover .vr-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .vr-track { animation: none; } }
`;

const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

function Sep({ tone }: { tone: string }) {
  return <span className="mx-6 inline-block h-1.5 w-1.5 rotate-45 rounded-[1px] sm:mx-9" style={{ background: tone, boxShadow: `0 0 8px ${tone}66` }} />;
}

export function ValueRibbon() {
  const caps = [...CAPS, ...CAPS];
  const outs = [...OUTCOMES, ...OUTCOMES];
  return (
    <section aria-label="Capabilities and outcomes" className="relative z-10 w-full overflow-hidden border-y border-white/[0.05] py-8 lg:py-10">
      <style>{KF}</style>

      {/* top · capabilities → moves right-to-left */}
      <div className="vr-mask overflow-hidden" style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)", maskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)" }}>
        <div className="vr-track items-center" style={{ ["--vr-dur" as string]: "46s" }}>
          {caps.map((c, i) => (
            <span key={`c-${i}`} className="flex shrink-0 items-center">
              <span className="whitespace-nowrap text-[clamp(1rem,1.6vw,1.35rem)] font-medium tracking-tight text-white/55 transition-colors duration-300 hover:text-white" style={{ fontFamily: "var(--font-display)" }}>{c}</span>
              <Sep tone="#22d3ee" />
            </span>
          ))}
        </div>
      </div>

      {/* bottom · outcomes ← moves left-to-right */}
      <div className="vr-mask mt-5 overflow-hidden lg:mt-6" style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)", maskImage: "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)" }}>
        <div className="vr-track rev items-center" style={{ ["--vr-dur" as string]: "54s" }}>
          {outs.map((o, i) => (
            <span key={`o-${i}`} className="flex shrink-0 items-center">
              <span className="whitespace-nowrap" style={{ fontFamily: MONO }}>
                <span className="text-[clamp(1rem,1.6vw,1.3rem)] font-semibold tabular-nums text-emerald-300">{o.stat}</span>
                <span className="ml-2 text-[clamp(0.85rem,1.3vw,1.05rem)] text-[#7c8ea6]">{o.label}</span>
              </span>
              <Sep tone="#a78bfa" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
