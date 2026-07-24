import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "CacheMind · Performance Lab",
  description: "AI infrastructure benchmark laboratory — measure CacheMind's impact on GPU usage, cost, latency and semantic cache efficiency under reproducible workloads.",
};

export default function PerformanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${sans.variable}`} style={{ fontFamily: "var(--font-sans)" }}>
      {children}
    </div>
  );
}
