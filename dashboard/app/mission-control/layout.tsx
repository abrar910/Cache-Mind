import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";

const display = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-display", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "CacheMind · Mission Control",
  description: "Operations console for the CacheMind intelligent inference gateway — live decisions, semantic cache, GPU cluster health and predictive operations.",
};

export default function MissionControlLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${sans.variable}`} style={{ fontFamily: "var(--font-sans)" }}>
      {children}
    </div>
  );
}
