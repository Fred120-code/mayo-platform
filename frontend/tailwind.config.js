/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#141413",
        paper: "#faf9f5",
        mist: "#e8e6dc",
        stone: "#b0aea5",
        muted: "#5e5d59",
        accent: "#d97757",
        sky: "#6a9bcc",
        moss: "#788c5d",
        brick: "#b5483a",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(20,20,19,.04), 0 12px 32px rgba(20,20,19,.06)",
      },
    },
  },
  plugins: [],
};
