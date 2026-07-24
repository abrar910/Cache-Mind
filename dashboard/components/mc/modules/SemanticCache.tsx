"use client";

import { useMC } from "../lib/provider";
import { num } from "../lib/format";
import { AreaTrend, Bars } from "../ui/charts";
import { C, Icon, Kpi, Meter, MONO, Panel, Td, Th } from "../ui/kit";

const PIPELINE = ["Incoming prompt", "MiniLM embedding", "FAISS vector search", "Nearest neighbour", "Similarity ≥ 0.85 → HIT"];

export function SemanticCache() {
  const { data } = useMC();
  const s = data.semantic;
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Index size" value={num(s.indexSize)} unit="vec" tone={C.text} sub="MiniLM · 384-dim" />
        <Kpi label="Semantic hit" value={`${s.hitPct}`} unit="%" tone="#a371f7" />
        <Kpi label="Exact hit" value={`${s.exactPct}`} unit="%" tone={C.healthy} />
        <Kpi label="Vector search p95" value={`${s.searchP95Ms}`} unit="ms" tone={C.text} sub="FAISS IVF" />
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel title="Semantic pipeline">
          <div className="flex flex-col gap-1.5">
            {PIPELINE.map((step, i) => (
              <div key={step} className="flex items-center gap-3 rounded-md border px-3 py-2" style={{ borderColor: C.border }}>
                <span className="grid h-6 w-6 place-items-center rounded text-[10px] font-semibold" style={{ background: "rgba(163,113,247,0.14)", color: "#a371f7", fontFamily: MONO }}>{i + 1}</span>
                <span className="text-[12px]" style={{ color: C.text, fontFamily: MONO }}>{step}</span>
                {i === PIPELINE.length - 1 && <span className="ml-auto text-[10.5px] font-semibold" style={{ color: C.healthy, fontFamily: MONO }}>GPU skipped</span>}
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Similarity distribution">
          <Bars data={s.simDist} color="#a371f7" height={168} />
          <div className="mt-1 text-[10.5px]" style={{ color: C.faint, fontFamily: MONO }}>threshold 0.85 · green buckets are served from cache</div>
        </Panel>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-2">
        <Panel title="Index growth · vectors">
          <AreaTrend data={s.growth} color="#a371f7" label="vectors" height={160} />
        </Panel>
        <Panel title="Top cached queries" pad={false}>
          <div className="overflow-x-auto px-3.5 py-2">
            <table className="w-full min-w-[360px]">
              <thead><tr><Th>query</Th><Th>hits</Th><Th>sim</Th></tr></thead>
              <tbody>
                {s.topQueries.map((q) => (
                  <tr key={q.q} style={{ borderTop: `1px solid ${C.border}` }}>
                    <Td><span style={{ color: C.text }}>{q.q}</span></Td>
                    <Td>{num(q.hits)}</Td>
                    <Td><span style={{ color: C.healthy }}>{q.sim.toFixed(2)}</span></Td>
                  </tr>
                ))}
                {s.topQueries.length === 0 && <tr><Td>—</Td><Td>—</Td><Td>—</Td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}
