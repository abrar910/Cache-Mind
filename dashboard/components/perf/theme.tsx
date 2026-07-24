"use client";

// Premium theme layer for Performance Lab — matches the marketing site's aesthetic
// (Space Grotesk display, electric cyan → violet, glass cards, aurora) while keeping
// the benchmark-report structure. Reuses mc Icon/Ring/Meter/charts with these colors.

import type { ReactNode } from "react";

export const P = {
  bg: "#05060a",
  cyan: "#22d3ee",
  cyan2: "#67e8f9",
  violet: "#a78bfa",
  green: "#34d399",
  amber: "#fbbf24",
  red: "#f87171",
  text: "#e9eef8",
  muted: "#9aa7bd",
  faint: "#66738a",
  glass: "rgba(255,255,255,0.035)",
  glassHi: "rgba(255,255,255,0.06)",
  border: "rgba(255,255,255,0.10)",
  borderHi: "rgba(255,255,255,0.18)",
};
export const DISPLAY = "var(--font-display, ui-sans-serif)";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

/** Layered aurora background (cyan + violet glows + faint grid), fixed behind content. */
export function Aurora() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" style={{ background: P.bg }}>
      <div className="absolute -left-[20%] -top-[25%] h-[75vh] w-[75vh] rounded-full opacity-50 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.20), transparent 62%)" }} />
      <div className="absolute -bottom-[25%] -right-[20%] h-[75vh] w-[75vh] rounded-full opacity-40 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(167,139,250,0.18), transparent 62%)" }} />
      <div className="absolute inset-0" style={{
        backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
        backgroundSize: "46px 46px",
        maskImage: "radial-gradient(ellipse at 50% 0%, black, transparent 78%)",
        WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black, transparent 78%)",
      }} />
    </div>
  );
}

export function GlassCard({ title, right, children, className = "", pad = true, glow = false }: {
  title?: string; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean; glow?: boolean;
}) {
  return (
    <section className={`rounded-2xl border ${className}`} style={{ borderColor: P.border, background: P.glass, backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", boxShadow: glow ? "0 0 50px rgba(34,211,238,0.07)" : "0 12px 40px rgba(0,0,0,0.3)" }}>
      {title && (
        <header className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: P.border }}>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: P.cyan2, fontFamily: MONO }}>{title}</h3>
          {right}
        </header>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </section>
  );
}

export function GradientText({ children }: { children: ReactNode }) {
  return <span style={{ background: "linear-gradient(100deg,#eaf6ff,#7dd3fc,#a78bfa)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{children}</span>;
}

export function PrimaryButton({ children, onClick, disabled, full = false }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; full?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-semibold text-[#04121a] transition-transform active:scale-[0.98] disabled:opacity-50 ${full ? "w-full py-3.5 text-[14px]" : "px-6 py-3 text-[14px]"}`}>
      <span className="absolute inset-0 bg-gradient-to-r from-cyan-300 via-cyan-400 to-violet-400" />
      <span className="absolute inset-0 opacity-0 blur-lg transition-opacity duration-300 group-hover:opacity-60 bg-gradient-to-r from-cyan-300 to-violet-400" />
      <span className="pointer-events-none absolute -inset-y-8 -left-1/2 w-1/2 rotate-12 bg-white/40 blur-md transition-transform duration-700 group-hover:translate-x-[320%]" />
      <span className="relative z-10 flex items-center gap-2">{children}</span>
    </button>
  );
}

export function GhostButton({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled}
      className="inline-flex items-center gap-2 rounded-full border px-6 py-3 text-[14px] font-medium backdrop-blur-md transition-colors hover:brightness-125 disabled:opacity-40"
      style={{ borderColor: P.borderHi, background: "rgba(255,255,255,0.04)", color: P.text }}>
      {children}
    </button>
  );
}

export function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <div className="mb-2.5 flex items-center gap-2.5">
        <span className="h-px w-6" style={{ background: "rgba(34,211,238,0.6)" }} />
        <span className="text-[11px] font-medium tracking-[0.2em]" style={{ color: "rgba(103,232,249,0.9)", fontFamily: DISPLAY }}>{eyebrow.toUpperCase()}</span>
      </div>
      <h2 className="text-[clamp(1.5rem,2.8vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.02em]" style={{ color: "#fff", fontFamily: DISPLAY }}>{title}</h2>
      {sub && <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed" style={{ color: P.muted }}>{sub}</p>}
    </div>
  );
}
