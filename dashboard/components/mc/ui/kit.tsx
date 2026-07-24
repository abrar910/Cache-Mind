"use client";

// Enterprise UI kit for Mission Control. Restrained, dense, professional —
// GitHub/Grafana/Datadog-flavored, deliberately NOT the cyan/violet marketing site.

import type { ReactNode } from "react";
import type { Health, Severity } from "../lib/types";

export const C = {
  bg: "#0b0e13",
  panel: "#12161d",
  panel2: "#161b24",
  border: "rgba(148,163,184,0.12)",
  borderStrong: "rgba(148,163,184,0.22)",
  text: "#e6e9ef",
  muted: "#93a1b3",
  faint: "#64748b",
  accent: "#4f8cff",
  healthy: "#3fb950",
  busy: "#58a6ff",
  idle: "#6b7280",
  warning: "#d29922",
  draining: "#f0883e",
  critical: "#f85149",
  info: "#58a6ff",
} as const;

export const CHART = ["#58a6ff", "#3fb950", "#a371f7", "#39c5cf", "#d29922", "#f85149"];
export const MONO = "ui-monospace, 'SF Mono', SFMono-Regular, Menlo, monospace";

export const statusColor = (s: Health | Severity): string =>
  ({ healthy: C.healthy, busy: C.busy, idle: C.idle, warning: C.warning, draining: C.draining, critical: C.critical, offline: C.faint, info: C.info } as any)[s] ?? C.faint;

/* ── layout primitives ─────────────────────────────────────── */
export function Panel({ title, right, children, className = "", pad = true }: { title?: string; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`rounded-lg border ${className}`} style={{ borderColor: C.border, background: C.panel }}>
      {title && (
        <header className="flex items-center justify-between border-b px-3.5 py-2.5" style={{ borderColor: C.border }}>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em]" style={{ color: C.muted, fontFamily: MONO }}>{title}</h3>
          {right}
        </header>
      )}
      <div className={pad ? "p-3.5" : ""}>{children}</div>
    </section>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2.5 mt-1 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-[3px] rounded" style={{ background: C.accent }} />
        <span className="text-[12px] font-semibold" style={{ color: C.text }}>{children}</span>
      </div>
      {right}
    </div>
  );
}

/* ── KPI card with sparkline slot ───────────────────────────── */
export function Kpi({ label, value, unit, delta, deltaInvert, tone = C.text, spark, sub }: { label: string; value: string; unit?: string; delta?: number; deltaInvert?: boolean; tone?: string; spark?: ReactNode; sub?: string }) {
  return (
    <div className="rounded-lg border px-3.5 py-3" style={{ borderColor: C.border, background: C.panel }}>
      <div className="flex items-start justify-between">
        <div className="text-[10.5px] font-medium uppercase tracking-[0.08em]" style={{ color: C.faint, fontFamily: MONO }}>{label}</div>
        {delta !== undefined && <Delta v={delta} invert={deltaInvert} />}
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="text-[22px] font-semibold leading-none tabular-nums" style={{ color: tone, fontFamily: MONO }}>{value}</span>
        {unit && <span className="text-[12px]" style={{ color: C.faint, fontFamily: MONO }}>{unit}</span>}
      </div>
      {sub && <div className="mt-1 text-[10.5px]" style={{ color: C.faint, fontFamily: MONO }}>{sub}</div>}
      {spark && <div className="mt-2 h-8">{spark}</div>}
    </div>
  );
}

export function Delta({ v, invert = false }: { v: number; invert?: boolean }) {
  const good = invert ? v < 0 : v > 0;
  const color = v === 0 ? C.faint : good ? C.healthy : C.critical;
  const arrow = v === 0 ? "→" : v > 0 ? "▲" : "▼";
  return (
    <span className="flex items-center gap-0.5 text-[10.5px] font-medium tabular-nums" style={{ color, fontFamily: MONO }}>
      {arrow} {Math.abs(v)}%
    </span>
  );
}

/* ── status ─────────────────────────────────────────────────── */
export function Dot({ status, pulse = false }: { status: Health | Severity; pulse?: boolean }) {
  const c = statusColor(status);
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${pulse ? "animate-pulse" : ""}`} style={{ background: c, boxShadow: `0 0 0 3px ${c}22` }} />;
}

export function StatusPill({ status, label }: { status: Health | Severity; label?: string }) {
  const c = statusColor(status);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize" style={{ color: c, borderColor: `${c}44`, background: `${c}14`, fontFamily: MONO }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
      {label ?? status}
    </span>
  );
}

export function Badge({ children, tone = C.muted }: { children: ReactNode; tone?: string }) {
  return <span className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px]" style={{ color: tone, borderColor: `${tone}33`, background: `${tone}10`, fontFamily: MONO }}>{children}</span>;
}

/* ── meters ─────────────────────────────────────────────────── */
export function Meter({ value, tone = C.accent, height = 6 }: { value: number; tone?: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full" style={{ height, background: "rgba(148,163,184,0.12)" }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: tone }} />
    </div>
  );
}

export function Ring({ value, size = 60, tone = C.healthy, label }: { value: number; size?: number; tone?: string; label?: string }) {
  const r = 15.5, circ = 2 * Math.PI * r, off = circ - (Math.max(0, Math.min(100, value)) / 100) * circ;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="3" />
        <circle cx="18" cy="18" r={r} fill="none" stroke={tone} strokeWidth="3" strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.6s" }} />
      </svg>
      <span className="absolute text-center text-[12px] font-semibold tabular-nums" style={{ color: C.text, fontFamily: MONO }}>{label ?? `${Math.round(value)}%`}</span>
    </div>
  );
}

/* ── table ──────────────────────────────────────────────────── */
export function Th({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <th className={`whitespace-nowrap pb-2 pr-4 text-left text-[10px] font-medium uppercase tracking-[0.06em] ${className}`} style={{ color: C.faint, fontFamily: MONO }}>{children}</th>;
}
export function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`whitespace-nowrap py-1.5 pr-4 text-[12px] ${className}`} style={{ color: C.text, fontFamily: MONO }}>{children}</td>;
}

export function Skeleton({ h = 16, w = "100%" }: { h?: number; w?: number | string }) {
  return <div className="animate-pulse rounded" style={{ height: h, width: w, background: "rgba(148,163,184,0.1)" }} />;
}

export function Waiting({ label = "connecting to gateway…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent" style={{ borderColor: `${C.accent} transparent ${C.accent} ${C.accent}` }} />
      <span className="text-[11px]" style={{ color: C.faint, fontFamily: MONO }}>{label}</span>
    </div>
  );
}

/* ── icons ──────────────────────────────────────────────────── */
const P = ({ d }: { d: string }) => <path d={d} />;
const ICONS: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  flow: <><circle cx="5" cy="6" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><P d="M7 6h10M5 8v4a4 4 0 0 0 4 4h1M19 8v4a4 4 0 0 1-4 4h-1" /></>,
  vector: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><P d="M8 6h8M6 8v8a2 2 0 0 0 2 2h8" /></>,
  route: <><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><P d="M6 17V9a4 4 0 0 1 4-4h4M18 7v4" /></>,
  chip: <><rect x="7" y="7" width="10" height="10" rx="1" /><P d="M9 3v2M12 3v2M15 3v2M9 19v2M12 19v2M15 19v2M3 9h2M3 12h2M3 15h2M19 9h2M19 12h2M19 15h2" /></>,
  shield: <P d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3zM9.5 12l2 2 3.5-4" />,
  layers: <P d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5" />,
  k8s: <><P d="M12 3l7.5 4v8L12 21l-7.5-6V7L12 3z" /><circle cx="12" cy="12" r="2.5" /><P d="M12 5.5v3M12 15.5v3M6 9l2.5 1.5M15.5 13.5L18 15M6 15l2.5-1.5M15.5 10.5L18 9" /></>,
  network: <><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="15" width="6" height="6" rx="1" /><rect x="15" y="3" width="6" height="6" rx="1" /><rect x="3" y="15" width="6" height="6" rx="1" /><P d="M9 6h6M6 9v6M18 9v6M9 18h6" /></>,
  gauge: <><P d="M12 13l4-4M4 18a8 8 0 1 1 16 0" /><circle cx="12" cy="13" r="1.5" /></>,
  coin: <><ellipse cx="12" cy="7" rx="7" ry="3" /><P d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></>,
  bell: <P d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.5 20a2 2 0 0 1-3 0" />,
  spark: <P d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />,
  gear: <><circle cx="12" cy="12" r="3" /><P d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
  search: <><circle cx="11" cy="11" r="7" /><P d="M21 21l-4.3-4.3" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><P d="M12 7v5l3 2" /></>,
  chevron: <P d="M6 9l6 6 6-6" />,
  play: <P d="M7 5l12 7-12 7V5z" />,
  pause: <P d="M8 5v14M16 5v14" />,
  restart: <P d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4" />,
  bolt: <P d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />,
  cpu: <><rect x="7" y="7" width="10" height="10" rx="1" /><P d="M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2" /></>,
  activity: <P d="M3 12h4l3 8 4-16 3 8h4" />,
  thermo: <P d="M12 14V4a2 2 0 1 0-4 0v10a4 4 0 1 0 4 0z" />,
  external: <P d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  download: <P d="M12 3v12M7 11l5 5 5-5M5 21h14" />,
  file: <P d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM14 3v5h5" />,
  leaf: <P d="M11 20A7 7 0 0 1 4 13C4 7 12 4 20 4c0 8-3 16-9 16zM4 21c3.5-7 7-9.5 12-11" />,
  check: <P d="M20 6L9 17l-5-5" />,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><P d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></>,
  users: <><circle cx="9" cy="8" r="3" /><P d="M3 20a6 6 0 0 1 12 0M16 5.3a3 3 0 0 1 0 5.8M21 20a6 6 0 0 0-4.5-5.8" /></>,
  trendDown: <P d="M3 7l6 6 4-4 8 8M21 11v6h-6" />,
};

export function Icon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {ICONS[name] ?? ICONS.grid}
    </svg>
  );
}
