import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 950: "#070a14", 900: "#0a0e1a", 800: "#0f1526", 700: "#131a2e", 600: "#1a2340" },
        line: { DEFAULT: "#1f2a44", strong: "#2c3a5e" },
        fg: { DEFAULT: "#e6eaf5", muted: "#8f9bb8", faint: "#5f6b88" },
        brand: { DEFAULT: "#5b8cff", violet: "#8b6bff", cyan: "#3ad6e0" },
        ok: "#3ddc97",
        bad: "#ff6b7a",
        warn: "#ffb454",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: { panel: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -12px rgba(0,0,0,0.6)" },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: { rise: "rise 0.35s ease-out both" },
    },
  },
  plugins: [],
};
export default config;
