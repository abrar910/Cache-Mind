import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // dark, high-contrast, one clear accent
        base: "#0a0e14",
        panel: "#121821",
        panel2: "#1a2230",
        edge: "#232d3d",
        accent: "#22d3ee",     // cyan — the money/positive color
        good: "#34d399",
        warn: "#fbbf24",
        danger: "#f87171",
        muted: "#7c8aa0",
      },
      fontFamily: {
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
