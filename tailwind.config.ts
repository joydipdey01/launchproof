import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F3F5F9", 100: "#E3E8F1", 200: "#C7D0E3", 300: "#9AA9C9", 400: "#6B7FAD",
          500: "#4A5F91", 600: "#374A77", 700: "#2B3A5E", 800: "#1F2B47", 900: "#141D33",
        },
        accent: {
          50: "#FFF8EB", 100: "#FDEBC8", 200: "#F9D58F", 300: "#F2B85A", 400: "#E39B31",
          500: "#CC8220", 600: "#A9661A", 700: "#864F17",
        },
        sand: { 50: "#FCFAF7", 100: "#F6F1E9", 200: "#EBE3D4", 300: "#D9CEB9" },
        ink: { DEFAULT: "#1B2336", soft: "#4B5568", mute: "#7A8497" },
        ok: { DEFAULT: "#2F7D5B", soft: "#E4F1EA" },
        bad: { DEFAULT: "#B3423A", soft: "#F8E7E5" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "var(--font-bn)", "var(--font-hi)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-bn)", "var(--font-hi)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20,29,51,.05), 0 8px 24px -12px rgba(20,29,51,.18)",
        lift: "0 2px 4px rgba(20,29,51,.06), 0 18px 40px -16px rgba(20,29,51,.28)",
      },
    },
  },
  plugins: [],
};
export default config;
