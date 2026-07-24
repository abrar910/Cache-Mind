"use client";

import { useMC } from "../lib/provider";
import { C, Kpi, Meter, MONO, Panel, Td, Th, statusColor } from "../ui/kit";

const POD_STATUS: Record<string, any> = { Running: "healthy", Pending: "warning", CrashLoopBackOff: "critical", Succeeded: "info" };

export function Kubernetes() {
  const { data } = useMC();
  const { pods, namespaces } = data.k8s;
  if (!pods.length) {
    return <Panel title="Kubernetes"><div className="py-8 text-center text-[12px]" style={{ color: C.faint, fontFamily: MONO }}>Kubernetes topology is served by the demo/replay cluster model. Switch to Demo to inspect pods, namespaces and workloads.</div></Panel>;
  }
  const running = pods.filter((p) => p.status === "Running").length;
  return (
    <div className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Pods running" value={`${running}/${pods.length}`} tone={C.healthy} />
        <Kpi label="Namespaces" value={`${namespaces.length}`} tone={C.text} />
        <Kpi label="Restarts (total)" value={`${pods.reduce((a, p) => a + p.restarts, 0)}`} tone={C.warning} />
        <Kpi label="Nodes" value={`${new Set(pods.map((p) => p.node)).size}`} tone={C.text} />
      </div>

      <Panel title="Namespaces">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {namespaces.map((n) => (
            <div key={n.name} className="rounded-md border p-3" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between text-[12px]" style={{ fontFamily: MONO }}><span style={{ color: C.text }}>{n.name}</span><span style={{ color: C.faint }}>{n.pods} pods</span></div>
              <div className="mt-2 space-y-1.5">
                <div><div className="flex justify-between text-[10px]" style={{ fontFamily: MONO, color: C.faint }}><span>cpu</span><span>{n.cpuPct}%</span></div><Meter value={n.cpuPct} tone={C.accent} height={5} /></div>
                <div><div className="flex justify-between text-[10px]" style={{ fontFamily: MONO, color: C.faint }}><span>mem</span><span>{n.memPct}%</span></div><Meter value={n.memPct} tone="#a371f7" height={5} /></div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Workloads" pad={false}>
        <div className="overflow-x-auto px-3.5 py-2">
          <table className="w-full min-w-[720px]">
            <thead><tr>{["pod", "namespace", "node", "status", "replicas", "restarts", "cpu", "mem"].map((h) => <Th key={h}>{h}</Th>)}</tr></thead>
            <tbody>
              {pods.map((p) => (
                <tr key={p.name} style={{ borderTop: `1px solid ${C.border}` }}>
                  <Td><span style={{ color: C.text }}>{p.name}</span></Td>
                  <Td><span style={{ color: C.muted }}>{p.namespace}</span></Td>
                  <Td><span style={{ color: C.faint }}>{p.node}</span></Td>
                  <Td><span className="inline-flex items-center gap-1.5" style={{ color: statusColor(POD_STATUS[p.status]) }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: statusColor(POD_STATUS[p.status]) }} />{p.status}</span></Td>
                  <Td>{p.replicas}</Td>
                  <Td><span style={{ color: p.restarts > 0 ? C.warning : C.faint }}>{p.restarts}</span></Td>
                  <Td>{p.cpuPct}%</Td>
                  <Td>{p.memMb} MB</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
