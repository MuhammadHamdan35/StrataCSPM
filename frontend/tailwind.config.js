/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Geist",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          "sans-serif",
        ],
        mono: [
          '"Geist Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        vz: {
          canvas: "#FAFAFA",
          sidebar: "#F6F6F7",
          surface: "#FFFFFF",
          subtle: "#F4F4F5",
          ink: "#111111",
          muted: "#666666",
          accent: "#0066FF",
          darkCanvas: "#0A0A0B",
          darkSidebar: "#0F0F11",
          darkSurface: "#141417",
          darkSubtle: "#1C1C21",
          darkInk: "#FAFAFA",
          darkMuted: "#A1A1AA",
          darkAccent: "#3B82F6",
        },
      },
    },
  },
  plugins: [],
};
