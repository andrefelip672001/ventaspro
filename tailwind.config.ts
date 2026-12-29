import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#6A1FBF", // morado AKOMO
          dark: "#4B0F8C",
          deep: "#2E0A5C",
          soft: "#F1E8FC",
        },
        naranja: "#FF8A00", // acentos, botón "Comprar ahora"
        sol: "#FFC21A", // amarillo de etiquetas
        price: "#E11D2E", // precios (rojo, como en las tiendas grandes)
        negro: { DEFAULT: "#14111B", soft: "#201A2B" },
        neon: "#B057FF",
        noche: { DEFAULT: "#2E0A5C", soft: "#4B0F8C" },
        ink: {
          DEFAULT: "#111418",
          soft: "#1B1F26",
          muted: "#5B6470",
        },
        surface: "#F6F3FB",
        line: "#E5E7EB",
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.06), 0 4px 16px rgba(16,24,40,.06)",
      },
    },
  },
  plugins: [],
};

export default config;
