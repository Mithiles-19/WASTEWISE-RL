/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#060913",
          dark: "#0B0F19",
          card: "#0E1526",
          border: "#1E293B",
          cyan: "#00F2FE",
          neon: "#00E5FF",
          blue: "#3B82F6",
          violet: "#8B5CF6",
          green: "#10B981",
          yellow: "#F59E0B",
          orange: "#F97316",
          red: "#EF4444",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
        heading: ["Space Grotesk", "Sora", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 20px -3px rgba(0, 242, 254, 0.25)",
        "glow-lg": "0 0 35px -5px rgba(0, 242, 254, 0.4)",
        "glow-violet": "0 0 25px -3px rgba(139, 92, 246, 0.3)",
      },
    },
  },
  plugins: [],
}
