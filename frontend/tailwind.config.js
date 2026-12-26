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
        aws: {
          squid: "#16191F",
          darkBar: "#0A0E14",
          canvas: "#E9ECEF",
          darkCanvas: "#11161D",
          panel: "#FFFFFF",
          darkPanel: "#171E28",
          sub: "#F4F6F8",
          darkSub: "#1D2633",
          border: "#CFD6DE",
          darkBorder: "#2B3647",
          cobalt: "#0972D3",
          cobaltHover: "#0353A4",
          darkCobalt: "#539BF5",
        },
        cvss: {
          critical: "#91243E",
          criticalBright: "#C92A2A",
          high: "#DD6B20",
          medium: "#D4A017",
          low: "#0972D3",
          pass: "#1E8E3E",
        },
      },
    },
  },
  plugins: [],
};
