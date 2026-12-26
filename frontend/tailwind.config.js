/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "IBM Plex Sans", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "IBM Plex Mono", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      colors: {
        canvas: {
          light: "#F8FAFC",
          dark: "#0B0F17",
        },
        panel: {
          light: "#FFFFFF",
          dark: "#111827",
        },
        borderc: {
          light: "#E2E8F0",
          dark: "#1F2937",
        },
        ink: {
          light: "#0F172A",
          muted: "#475569",
          dark: "#F1F5F9",
          darkMuted: "#94A3B8",
        },
        accent: "#1D4ED8",
      },
    },
  },
  plugins: [],
};
