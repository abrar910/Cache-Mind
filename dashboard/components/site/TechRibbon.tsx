// Full-width infinite technology ribbon — logos only, transparent, edge-faded.
// Pure CSS transform animation (GPU-composited, 60fps). Hover pauses the row.

type Logo = { name: string; file: string; url: string };

const ROW_A: Logo[] = [
  { name: "Python", file: "python.svg", url: "https://www.python.org" },
  { name: "FastAPI", file: "fastapi.svg", url: "https://fastapi.tiangolo.com" },
  { name: "Redis", file: "redis.svg", url: "https://redis.io" },
  { name: "Hugging Face", file: "huggingface.svg", url: "https://huggingface.co" },
  { name: "PyTorch", file: "pytorch.svg", url: "https://pytorch.org" },
  { name: "Meta AI · FAISS", file: "meta.svg", url: "https://faiss.ai" },
  { name: "LightGBM", file: "lightgbm.svg", url: "https://lightgbm.readthedocs.io" },
  { name: "Docker", file: "docker.svg", url: "https://www.docker.com" },
  { name: "Kubernetes", file: "kubernetes.svg", url: "https://kubernetes.io" },
  { name: "NVIDIA", file: "nvidia.svg", url: "https://www.nvidia.com" },
];

const ROW_B: Logo[] = [
  { name: "Prometheus", file: "prometheus.svg", url: "https://prometheus.io" },
  { name: "Grafana", file: "grafana.svg", url: "https://grafana.com" },
  { name: "OpenTelemetry", file: "opentelemetry.svg", url: "https://opentelemetry.io" },
  { name: "GitHub", file: "github.svg", url: "https://github.com" },
  { name: "Linux", file: "linux.svg", url: "https://www.kernel.org" },
  { name: "Next.js", file: "nextdotjs.svg", url: "https://nextjs.org" },
  { name: "TypeScript", file: "typescript.svg", url: "https://www.typescriptlang.org" },
  { name: "Tailwind CSS", file: "tailwindcss.svg", url: "https://tailwindcss.com" },
  { name: "Framer Motion", file: "framer.svg", url: "https://www.framer.com/motion" },
];

const KF = `
@keyframes tr-scroll { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
.tr-track { display:flex; width:max-content; will-change:transform; animation: tr-scroll var(--tr-dur) linear infinite; }
.tr-track.rev { animation-direction: reverse; }
.tr-mask:hover .tr-track { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .tr-track { animation: none; } }
`;

function Row({ logos, dur, rev }: { logos: Logo[]; dur: string; rev?: boolean }) {
  const items = [...logos, ...logos];
  return (
    <div className="tr-mask overflow-hidden" style={{ WebkitMaskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)", maskImage: "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent)" }}>
      <div className={`tr-track${rev ? " rev" : ""}`} style={{ ["--tr-dur" as string]: dur }}>
        {items.map((l, i) => (
          <a key={`${l.name}-${i}`} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.name}
            className="flex shrink-0 items-center px-8 sm:px-11 lg:px-14">
            <img src={`/logos/${l.file}`} alt={l.name} draggable={false}
              className="h-6 w-auto select-none object-contain opacity-65 transition duration-300 ease-out hover:scale-110 hover:opacity-100 hover:[filter:brightness(1.2)] sm:h-7" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function TechRibbon() {
  return (
    <section aria-label="Technology stack" className="relative z-10 w-full py-16 lg:py-24">
      <style>{KF}</style>
      <div className="flex flex-col gap-8 lg:gap-10">
        <Row logos={ROW_A} dur="64s" />
        <Row logos={ROW_B} dur="72s" rev />
      </div>
    </section>
  );
}
