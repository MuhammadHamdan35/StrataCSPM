/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Display"',
          '"SF Pro Text"',
          "Inter",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          '"SF Mono"',
          '"IBM Plex Mono"',
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        apple: {
          canvas: "#F5F5F7",
          sidebar: "#F0F0F3",
          surface: "#FFFFFF",
          ink: "#1D1D1F",
          secondary: "#6E6E73",
          blue: "#0071E3",
          blueHover: "#0077ED",
          darkCanvas: "#000000",
          darkSidebar: "#161618",
          darkSurface: "#1C1C1E",
          darkElevated: "#2C2C2E",
          darkInk: "#F5F5F7",
          darkSecondary: "#98989D",
          darkBlue: "#0A84FF",
        },
      },
    },
  },
  plugins: [],
};
