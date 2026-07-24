"use client";

import { useMC } from "../lib/provider";
import { C, Icon, Kpi, Meter, MONO, Panel, Ring, statusColor } from "../ui/kit";

export function Predictive() {
  const { data } = useMC();
  const preds = data.predictions;
  const worst = preds[0];
  const worstGpu = data.gpus.find((g) => g.id === worst?.gpu);

  const cnt = (f: (r: (typeof preds)[number]) => boolean) => preds.filter(f).length;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Healthy" value={`${cnt((r) => r.status === "healthy")}`} tone={C.healthy} />
        <Kpi label="Warning" value={`${cnt((r) => r.status === "warning")}`} tone={C.warning} />
        <Kpi label="Critical" value={`${cnt((r) => r.status === "critical")}`} tone={C.critical} />
        <Kpi label="Next predicted failure" value={worst ? `${worst.rulHours}h` : "—"} tone={C.text} sub={worst?.gpu} />
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {preds.map((p) => {
          const tone = statusColor(p.status);
          return (
            <div key={p.gpu} className="rounded-lg border p-3.5" style={{ borderColor: `${tone}44`, background: C.panel }}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold" style={{ color: C.text, fontFamily: MONO }}>{p.gpu}</span>
                <Ring value={p.risk} tone={tone} size={52} label={`${p.risk}%`} />
              </div>
              <div className="mt-1 text-[10.5px]" style={{ color: tone, fontFamily: MONO }}>failure risk · {p.status}</div>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]" style={{ fontFamily: MONO }}>
                <div><div style={{ color: C.faint }}>REMAINING LIFE</div><div style={{ color: C.text }}>{p.rulHours} h</div></div>
                <div><div style={{ color: C.faint }}>CONFIDENCE</div><div style={{ color: C.text }}>{p.confidence}%</div></div>
              </div>
              <div className="mt-2.5 border-t pt-2" style={{ borderColor: C.border }}>
                <div className="text-[10px]" style={{ color: C.faint, fontFamily: MONO }}>DRIVERS</div>
                <ul className="mt-1 space-y-0.5">
                  {p.drivers.map((d) => <li key={d} className="text-[11px]" style={{ color: C.muted }}>· {d}</li>)}
                </ul>
                <span className="mt-2 inline-flex rounded px-2 py-0.5 text-[10.5px] font-semibold" style={{ color: tone, background: `${tone}18`, fontFamily: MONO }}>→ {p.recommendation}</span>
              </div>
            </div>
          );
        })}
      </div>

      {worstGpu && (
        <Panel title={`Telemetry drivers · ${worstGpu.id} (LightGBM feature signals)`}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Temperature", worstGpu.tempC, 95, `${worstGpu.tempC}°C`, worstGpu.tempC > 80],
              ["ECC errors", worstGpu.eccErrors, 40, `${worstGpu.eccErrors}`, worstGpu.eccErrors > 10],
              ["Power draw", Math.round((worstGpu.powerW / worstGpu.powerCapW) * 100), 100, `${worstGpu.powerW}W`, worstGpu.powerW / worstGpu.powerCapW > 0.9],
              ["Memory pressure", worstGpu.memPct, 100, `${worstGpu.memPct}%`, worstGpu.memPct > 85],
            ].map(([label, v, max, disp, warn]) => (
              <div key={label as string}>
                <div className="mb-1 flex justify-between text-[11px]" style={{ fontFamily: MONO }}><span style={{ color: C.muted }}>{label}</span><span style={{ color: warn ? C.warning : C.text }}>{disp}</span></div>
                <Meter value={((v as number) / (max as number)) * 100} tone={warn ? C.warning : C.accent} />
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
