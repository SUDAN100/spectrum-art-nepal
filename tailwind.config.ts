import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#7B302F",
          hover: "#622524",
          light: "#9A403F",
          dark: "#4E1D1C",
          50: "#FDF8F7",
          100: "#F8EDE9",
          200: "#ECCFC8",
          300: "#DFB1A7",
          400: "#B85B59",
          500: "#9E3E3D",
          600: "#8E3534",
          700: "#7B302F",
          800: "#602423",
          900: "#451A19",
        },
        secondary: {
          DEFAULT: "#F8F6F2",
          surface: "#F3EFE9",
        },
        accent: {
          DEFAULT: "#E9E0D9",
          light: "#F2ECE6",
          dark: "#D4C5B9",
        },
        charcoal: {
          DEFAULT: "#292929",
          light: "#404040",
          muted: "#777777",
          subtle: "#777777",
          border: "#E9E0D9",
        },
        background: "#FFFFFF",
      },
      fontFamily: {
        heading: ["var(--font-heading)", "DM Sans", "system-ui", "sans-serif"],
        serif: ["var(--font-heading)", "DM Sans", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        art: "0 8px 24px -12px rgba(41, 41, 41, 0.08)",
        "art-hover": "0 16px 32px -14px rgba(123, 48, 47, 0.12)",
        card: "0 2px 12px -4px rgba(41, 41, 41, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;
