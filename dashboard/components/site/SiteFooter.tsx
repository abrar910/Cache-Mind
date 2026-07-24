"use client";

type Link = { label: string; href: string; ext?: boolean };
const PLATFORM: Link[] = [
  { label: "Mission Control", href: "/mission-control" },
  { label: "Performance Lab", href: "/performance" },
  { label: "Live Architecture", href: "#blueprint" },
  { label: "Capabilities", href: "#core-intelligence" },
];
const TECH: Link[] = [
  { label: "FastAPI", href: "https://fastapi.tiangolo.com", ext: true },
  { label: "MiniLM", href: "https://www.sbert.net", ext: true },
  { label: "FAISS", href: "https://faiss.ai", ext: true },
  { label: "Redis", href: "https://redis.io", ext: true },
  { label: "Kubernetes", href: "https://kubernetes.io", ext: true },
  { label: "Prometheus", href: "https://prometheus.io", ext: true },
  { label: "NVIDIA DCGM", href: "https://developer.nvidia.com/dcgm", ext: true },
];
const RESOURCES: Link[] = [
  { label: "Documentation", href: "#faq" },
  { label: "GitHub", href: "https://github.com", ext: true },
  { label: "Architecture", href: "#blueprint" },
  { label: "Live Demo", href: "/" },
];

function FLink({ l }: { l: Link }) {
  return (
    <a href={l.href} {...(l.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="group relative inline-block w-fit text-[14px] text-[#8fa2ba] transition-colors hover:text-white">
      {l.label}
      <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-cyan-400/70 transition-transform duration-300 group-hover:scale-x-100" />
    </a>
  );
}

function Col({ title, links }: { title: string; links: Link[] }) {
  return (
    <div>
      <div className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b7891]">{title}</div>
      <ul className="mt-4 flex flex-col gap-3">
        {links.map((l) => <li key={l.label}><FLink l={l} /></li>)}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/[0.07]">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-10">
        {/* brand */}
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-400/30 to-violet-400/25 ring-1 ring-white/10">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
            </span>
            <span className="text-[16px] font-semibold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>CacheMind</span>
          </div>
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[#8a97ad]">
            The intelligence layer for AI infrastructure — one intelligent decision before every GPU request.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[12px] font-medium text-emerald-300" style={{ fontFamily: "ui-monospace, monospace" }}>
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Gateway Online
          </div>
        </div>

        <Col title="Platform" links={PLATFORM} />
        <Col title="Technology" links={TECH} />
        <Col title="Resources" links={RESOURCES} />
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-6 text-[12.5px] text-[#6b7891] sm:flex-row lg:px-10" style={{ fontFamily: "ui-monospace, monospace" }}>
          <span>© 2026 CacheMind · Built for the AI Innovation Hackathon.</span>
          <span>Built with ❤️ by Team Skylark</span>
        </div>
      </div>
    </footer>
  );
}
