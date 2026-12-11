import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        ink: { 950: "#07080d", 900: "#0b0d14", 800: "#11141d", 700: "#181c28", 600: "#232838" },
        drop: { DEFAULT: "#7c5cff", 400: "#9a82ff", 500: "#7c5cff", 600: "#6444ee" },
        mint: { DEFAULT: "#2ee6a6", 400: "#4df0b5", 500: "#2ee6a6", 600: "#12c98a" },
        sun: { DEFAULT: "#ffb547" },
      },
      keyframes: {
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
        pop: { "0%": { transform: "scale(.92)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        slideIn: { "0%": { transform: "translateX(100%)" }, "100%": { transform: "translateX(0)" } },
        fadeUp: { "0%": { transform: "translateY(10px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
        glow: { "0%,100%": { boxShadow: "0 0 0 0 rgba(124,92,255,.55)" }, "50%": { boxShadow: "0 0 24px 4px rgba(124,92,255,.55)" } },
        shimmer: { "0%": { backgroundPosition: "-200% 0" }, "100%": { backgroundPosition: "200% 0" } },
      },
      animation: {
        floaty: "floaty 3s ease-in-out infinite",
        pop: "pop .25s ease-out both",
        slideIn: "slideIn .3s cubic-bezier(.2,.8,.2,1) both",
        fadeUp: "fadeUp .35s ease-out both",
        glow: "glow 2.4s ease-in-out infinite",
        shimmer: "shimmer 3s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
