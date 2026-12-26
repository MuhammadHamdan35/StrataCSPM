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
        stonec: {
          canvas: "#EDEAE4",
          ribbon: "#E3DED4",
          ivory: "#F7F5F0",
          border: "#D6D0C4",
          ink: "#1A1D24",
          muted: "#57534E",
        },
        obsidian: {
          bar: "#111622",
          well: "#131822",
          border: "#263042",
        },
        marine: {
          bar: "#060911",
          canvas: "#0A0F1A",
          ribbon: "#0F1624",
          card: "#121A2A",
          border: "#22304A",
          well: "#080C15",
        },
        tealc: {
          base: "#0F766E",
          bright: "#14B8A6",
        },
      },
    },
  },
  plugins: [],
};
