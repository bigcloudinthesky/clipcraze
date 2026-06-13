import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#EEEEFF",
          100: "#D0D1FB",
          200: "#A8AAF6",
          300: "#7B7EF0",
          400: "#6366EC",
          500: "#5558E8",
          600: "#4447C9",
          700: "#3537A8",
          800: "#272887",
          900: "#191A66",
        },
        dark: {
          bg:       "#080808",
          surface:  "#111111",
          surface2: "#181818",
          border:   "#252525",
          muted:    "#888888",
          dim:      "#444444",
        },
      },
      fontFamily: {
        display: ["var(--font-bebas)", "cursive"],
        sans:    ["var(--font-dm-sans)", "sans-serif"],
      },
      animation: {
        "pulse-dot": "pulse-dot 2s cubic-bezier(0.4,0,0.6,1) infinite",
        "slide-up":  "slide-up .5s ease both",
        "fade-in":   "fade-in .3s ease both",
      },
      keyframes: {
        "pulse-dot": {
          "0%,100%": { opacity: "1" },
          "50%":     { opacity: "0.3" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to:   { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to:   { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
