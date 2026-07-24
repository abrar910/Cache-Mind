"use client";

// Themed Recharts wrappers. Modules pass plain data arrays; theming lives here.

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { C, MONO } from "./kit";

const grid = "rgba(148,163,184,0.10)";
const axisTick = { fontSize: 10, fill: C.faint, fontFamily: MONO } as const;

function TT({ active, payload, label, unit = "", labelText }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border px-2.5 py-1.5 text-[11px] shadow-lg" style={{ borderColor: C.borderStrong, background: "#0d1117", fontFamily: MONO }}>
      {labelText && <div className="mb-0.5" style={{ color: C.faint }}>{labelText}</div>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-1.5" style={{ color: C.text }}>
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
          <span style={{ color: C.muted }}>{p.name}</span>
          <span className="ml-auto tabular-nums">{typeof p.value === "number" ? p.value.toLocaleString() : p.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({ data, color = C.accent, height = 32, fill = true }: { data: { v: number }[]; color?: string; height?: number; fill?: boolean }) {
  const id = "sp" + color.replace(/[^a-z0-9]/gi, "");
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, bottom: 2, left: 0, right: 0 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={fill ? 0.35 : 0} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.6} fill={`url(#${id})`} isAnimationActive={false} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function AreaTrend({ data, color = C.accent, height = 160, unit = "", label }: { data: { t: number; v: number }[]; color?: string; height?: number; unit?: string; label?: string }) {
  const id = "at" + color.replace(/[^a-z0-9]/gi, "");
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, bottom: 0, left: -18, right: 6 }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.28} /><stop offset="100%" stopColor={color} stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="t" tick={axisTick} axisLine={false} tickLine={false} minTickGap={40} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip content={<TT unit={unit} labelText={label} />} />
        <Area type="monotone" dataKey="v" name={label} stroke={color} strokeWidth={1.8} fill={`url(#${id})`} isAnimationActive={false} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MultiLine({ data, lines, height = 180, unit = "" }: { data: any[]; lines: { key: string; color: string; label: string }[]; height?: number; unit?: string }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 6, bottom: 0, left: -18, right: 6 }}>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="t" tick={axisTick} axisLine={false} tickLine={false} minTickGap={40} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip content={<TT unit={unit} />} />
        {lines.map((l) => <Line key={l.key} type="monotone" dataKey={l.key} name={l.label} stroke={l.color} strokeWidth={1.7} dot={false} isAnimationActive={false} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function StackedCost({ data, height = 180 }: { data: { t: number; without: number; with: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, bottom: 0, left: -18, right: 6 }}>
        <defs>
          <linearGradient id="cwithout" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.critical} stopOpacity={0.3} /><stop offset="100%" stopColor={C.critical} stopOpacity={0} /></linearGradient>
          <linearGradient id="cwith" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.healthy} stopOpacity={0.35} /><stop offset="100%" stopColor={C.healthy} stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="t" tick={axisTick} axisLine={false} tickLine={false} minTickGap={40} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip content={<TT unit="$" />} />
        <Area type="monotone" dataKey="without" name="Without CacheMind" stroke={C.critical} strokeWidth={1.6} fill="url(#cwithout)" isAnimationActive={false} dot={false} />
        <Area type="monotone" dataKey="with" name="With CacheMind" stroke={C.healthy} strokeWidth={1.6} fill="url(#cwith)" isAnimationActive={false} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars({ data, color = C.accent, height = 150 }: { data: { bucket: string; count: number }[]; color?: string; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 6, bottom: 0, left: -18, right: 6 }}>
        <CartesianGrid stroke={grid} vertical={false} />
        <XAxis dataKey="bucket" tick={axisTick} axisLine={false} tickLine={false} />
        <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} />
        <Tooltip content={<TT />} cursor={{ fill: "rgba(148,163,184,0.06)" }} />
        <Bar dataKey="count" name="queries" radius={[3, 3, 0, 0]} isAnimationActive={false}>
          {data.map((d, i) => <Cell key={i} fill={d.bucket.startsWith("0.85") || d.bucket.startsWith("0.9") ? C.healthy : color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, height = 170 }: { data: { name: string; value: number; color: string }[]; height?: number }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={false}>
            {data.map((d, i) => <Cell key={i} fill={d.color} />)}
          </Pie>
          <Tooltip content={<TT />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="text-[18px] font-semibold tabular-nums" style={{ color: C.text, fontFamily: MONO }}>{total.toLocaleString()}</div>
          <div className="text-[9.5px]" style={{ color: C.faint, fontFamily: MONO }}>total</div>
        </div>
      </div>
    </div>
  );
}
