/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",     // texte principal (slate 900)
        paper: "#f6f7f9",   // fonds secondaires, champs
        mist: "#dde2e8",    // bordures
        stone: "#94a3b8",   // texte désactivé, placeholders
        muted: "#4b5563",   // texte secondaire
        accent: "#1f3a5f",  // bleu marine : liens, sélection, éléments actifs
        warn: "#a15c07",    // ambre : avertissements, interception
        sky: "#2b6cb0",     // information
        moss: "#2f7d4f",    // succès
        brick: "#b42318",   // erreur
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      // Arrondis volontairement faibles pour un rendu d'outil technique.
      borderRadius: {
        md: "4px",
        lg: "4px",
        xl: "4px",
        "2xl": "6px",
        "3xl": "6px",
      },
      boxShadow: {
        card: "none",
      },
    },
  },
  plugins: [],
};
