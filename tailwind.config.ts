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
        primary: "#000000",
        "on-primary": "#ffffff",
        ink: "#000000",
        body: "#666666",
        "body-muted": "#959494",
        hairline: "#ebebeb",
        "hairline-dark": "#26263a",
        canvas: "#ffffff",
        "canvas-dark": "#010120",
        "surface-dark-soft": "#181a30",
        "surface-dark-hover": "#252842",
        "on-dark": "#ffffff",
        "on-dark-muted": "#a5a7bc",
        "accent-orange": "#fc4c02",
        "accent-magenta": "#ef2cc1",
        "accent-periwinkle": "#bdbbff",
        "accent-mint": "#c8f6f9",
        "semantic-success": "#059669",
        "semantic-success-bg": "#ecfdf5",
        "semantic-warning": "#d97706",
        "semantic-warning-bg": "#fffbeb",
        "semantic-error": "#dc2626",
        "semantic-error-bg": "#fef2f2",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "-apple-system", "BlinkMacSystemFont", "Helvetica Neue", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        xs: "3.25px",
        sm: "4px",
        md: "8px",
      },
    },
  },
  plugins: [],
};

export default config;
