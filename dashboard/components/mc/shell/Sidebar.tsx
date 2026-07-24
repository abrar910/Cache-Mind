"use client";

import { MODULES, type ModuleKey } from "../lib/types";
import { C, Icon, MONO } from "../ui/kit";

const GROUPS = ["Operations", "Intelligence", "Infrastructure", "Analytics", "System"] as const;

export function Sidebar({ active, onSelect, open }: { active: ModuleKey; onSelect: (k: ModuleKey) => void; open: boolean }) {
  return (
    <aside className={`${open ? "flex" : "hidden"} sticky top-0 h-screen w-[228px] shrink-0 flex-col border-r lg:flex`} style={{ borderColor: C.border, background: "#0d1117" }}>
      {/* brand */}
      <div className="flex items-center gap-2.5 border-b px-4 py-3.5" style={{ borderColor: C.border }}>
        <span className="grid h-7 w-7 place-items-center rounded-md" style={{ background: "linear-gradient(135deg,#1f6feb,#388bfd)" }}>
          <span className="h-2.5 w-2.5 rounded-sm bg-white/90" />
        </span>
        <div>
          <div className="text-[13.5px] font-semibold leading-none" style={{ color: C.text }}>CacheMind</div>
          <div className="mt-0.5 text-[9px] font-medium tracking-[0.18em]" style={{ color: C.faint, fontFamily: MONO }}>MISSION CONTROL</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {GROUPS.map((g) => (
          <div key={g} className="mb-3">
            <div className="px-2.5 pb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.12em]" style={{ color: C.faint, fontFamily: MONO }}>{g}</div>
            {MODULES.filter((m) => m.group === g).map((m) => {
              const on = active === m.k;
              return (
                <button key={m.k} onClick={() => onSelect(m.k)}
                  className="mb-0.5 flex w-full items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[12.5px] transition-colors"
                  style={{ color: on ? C.text : C.muted, background: on ? "rgba(88,166,255,0.10)" : "transparent" }}>
                  <span style={{ color: on ? C.accent : C.faint }}><Icon name={m.icon} className="h-[15px] w-[15px]" /></span>
                  <span className="truncate">{m.label}</span>
                  {on && <span className="ml-auto h-4 w-[2px] rounded" style={{ background: C.accent }} />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <a href="/site" className="flex items-center gap-2 border-t px-4 py-3 text-[11.5px] transition-colors hover:brightness-125" style={{ borderColor: C.border, color: C.faint, fontFamily: MONO }}>
        <Icon name="external" className="h-3.5 w-3.5" /> Back to site
      </a>
    </aside>
  );
}
