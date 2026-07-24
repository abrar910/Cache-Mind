import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./site.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CacheMind — The intelligence layer for AI infrastructure",
  description:
    "CacheMind is an intelligent inference gateway that cuts GPU cost through semantic caching, cost-aware routing, predictive scaling and failure-aware scheduling.",
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`site-root ${display.variable} ${sans.variable}`} style={{ fontFamily: "var(--font-sans)" }}>
      {children}
    </div>
  );
}
