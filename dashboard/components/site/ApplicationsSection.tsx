"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

type App = { title: string; desc: string; tone: string; icon: ReactNode };

const APPS: App[] = [
  { title: "Enterprise Chatbots", tone: "#22d3ee", icon: <IChat />, desc: "Answer repeated conversational prompts instantly from cache, cutting GPU calls across high-volume chat traffic." },
  { title: "Customer Support AI", tone: "#a78bfa", icon: <IHeadset />, desc: "Resolve recurring tickets with semantic cache hits, so support scales without scaling GPU spend." },
  { title: "Healthcare AI", tone: "#22d3ee", icon: <IHealth />, desc: "Serve repeated medical knowledge queries faster with exact and semantic cache while reducing GPU inference cost." },
  { title: "Financial Services", tone: "#a78bfa", icon: <ICoin />, desc: "Route compliance-sensitive queries to the cheapest capable model without compromising accuracy." },
  { title: "Education", tone: "#22d3ee", icon: <ICap />, desc: "Deliver instant answers to common student questions by reusing cached responses at massive scale." },
  { title: "Document Intelligence", tone: "#a78bfa", icon: <IDoc />, desc: "Cache structured extraction results across similar documents to avoid redundant inference." },
  { title: "RAG Systems", tone: "#22d3ee", icon: <ISearch />, desc: "Skip the GPU when a semantically similar retrieval query has already been answered." },
  { title: "Legal AI", tone: "#a78bfa", icon: <IScale />, desc: "Reuse answers to recurring legal research prompts while reserving premium models for novel questions." },
  { title: "Government Services", tone: "#22d3ee", icon: <IBank />, desc: "Handle high-concurrency public queries reliably with predictive scaling and failure-aware routing." },
];

export function ApplicationsSection() {
  return (
    <section id="applications" className="relative z-10 mx-auto max-w-7xl px-6 py-16 lg:px-10 lg:py-24">
      <div className="pointer-events-none absolute left-1/2 top-16 -z-10 h-72 w-[620px] -translate-x-1/2 rounded-full opacity-40 blur-[130px]" style={{ background: "radial-gradient(circle, rgba(34,211,238,0.09), rgba(167,139,250,0.06) 55%, transparent 75%)" }} />

      <SectionHeading
        align="center"
        eyebrow="REAL-WORLD APPLICATIONS"
        title={<>Built for every <span className="text-gradient">AI workload.</span></>}
        lede="Wherever requests repeat, CacheMind turns expensive inference into instant cache — across every industry."
      />

      <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {APPS.map((a, i) => (
          <Reveal key={a.title} delay={(i % 3) * 0.06} y={26}>
            <motion.div
              initial={{ boxShadow: "0 8px 30px rgba(0,0,0,0.28)" }}
              whileHover={{ y: -5, scale: 1.02, boxShadow: `0 14px 44px rgba(0,0,0,0.36), 0 0 30px ${a.tone}33` }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="group h-full cursor-pointer rounded-2xl border border-white/10 bg-white/[0.025] p-6 backdrop-blur-xl transition-colors duration-300 hover:border-white/20"
            >
              <div
                className="grid h-12 w-12 place-items-center rounded-xl transition-transform duration-300 group-hover:rotate-6"
                style={{ background: `linear-gradient(145deg, ${a.tone}26, ${a.tone}0d)`, color: a.tone, boxShadow: `inset 0 0 0 1px ${a.tone}33` }}
              >
                {a.icon}
              </div>
              <h3 className="mt-5 text-[1.15rem] font-semibold tracking-tight text-white" style={{ fontFamily: "var(--font-display)" }}>{a.title}</h3>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#9aa7bd]">{a.desc}</p>
            </motion.div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ── icons ── */
function s(children: ReactNode) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{children}</svg>;
}
function IChat() { return s(<><path d="M21 15a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z" /><path d="M8 9h8M8 13h5" /></>); }
function IHeadset() { return s(<><path d="M4 13a8 8 0 0 1 16 0" /><rect x="2.5" y="13" width="4" height="7" rx="1.5" /><rect x="17.5" y="13" width="4" height="7" rx="1.5" /><path d="M20 20a3 3 0 0 1-3 3h-3" /></>); }
function IHealth() { return s(<><path d="M3 12h4l2-5 4 10 2-5h6" /></>); }
function ICoin() { return s(<><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6" /><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>); }
function ICap() { return s(<><path d="M12 3 2 8l10 5 10-5-10-5z" /><path d="M6 10.5V15c0 1.5 3 3 6 3s6-1.5 6-3v-4.5" /></>); }
function IDoc() { return s(<><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>); }
function ISearch() { return s(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3M8 11h6M11 8v6" /></>); }
function IScale() { return s(<><path d="M12 3v18M6 21h12M4 7h16M4 7l-2 5a3 3 0 0 0 6 0zM20 7l-2 5a3 3 0 0 0 6 0z" /></>); }
function IBank() { return s(<><path d="M3 10 12 4l9 6M4 10v8m4-8v8m8-8v8m4-8v8M3 21h18" /></>); }
