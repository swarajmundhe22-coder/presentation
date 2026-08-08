import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans:    ["DM Sans", "Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        display: ["Sora", "DM Sans", "system-ui", "sans-serif"],
        mono:    ["JetBrains Mono", "IBM Plex Mono", "SFMono-Regular", "Consolas", "monospace"],
      },
      fontSize: {
        // Extended type scale matching CSS variables — body minimum 16px for WCAG readability
        "h1": ["clamp(2.25rem, 4.5vw, 3.75rem)", { lineHeight: "1.05", letterSpacing: "-0.03em", fontWeight: "900" }],
        "h2": ["clamp(1.75rem, 3.25vw, 2.75rem)", { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "800" }],
        "h3": ["clamp(1.375rem, 2.5vw, 2.125rem)", { lineHeight: "1.15", letterSpacing: "-0.01em", fontWeight: "700" }],
        "h4": ["clamp(1.125rem, 1.75vw, 1.5rem)", { lineHeight: "1.2", fontWeight: "700" }],
        "h5": ["clamp(1rem, 1.25vw, 1.25rem)", { lineHeight: "1.25", letterSpacing: "0.01em", fontWeight: "600" }],
        "h6": ["clamp(0.875rem, 1vw, 1rem)", { lineHeight: "1.3", letterSpacing: "0.02em", fontWeight: "600" }],
        "body":   ["clamp(1rem, 1.2vw, 1.0625rem)", { lineHeight: "1.65" }],
        "body-sm":["clamp(0.9375rem, 1vw, 1rem)", { lineHeight: "1.6" }],
        "caption":["clamp(0.8125rem, 0.9vw, 0.875rem)", { lineHeight: "1.45" }],
        "label":  ["clamp(0.6875rem, 0.8vw, 0.75rem)", { lineHeight: "1.3", letterSpacing: "0.08em" }],
        "small":  ["clamp(0.625rem, 0.7vw, 0.6875rem)", { lineHeight: "1.25" }],
        "meta":   ["clamp(0.5625rem, 0.6vw, 0.625rem)", { lineHeight: "1.25", letterSpacing: "0.12em" }],
      },
      colors: {
        /* Background levels — warm charcoal */
        background: '#181A1C',
        foreground: '#E4E1DB',
        'muted-foreground': '#979189',
        bg: "#181A1C",
        'bg-1': "#212326",
        'bg-2': "#2A2D31",
        'bg-3': "#333538",
        fg: "#E4E1DB",

        /* Brand accents — brass + terracotta */
        accent: "#C49B3D",
        'accent-hover': "#D4AB4D",
        magenta: "#C94444",
        blue: "#B85533",
        'blue-hover': "#C86543",
        signal: "#D49B3D",
        teal: "#2D8A7B",
        emerald: "#4A8C6E",
        cyan: "#2D8A7B",

        /* Semantic states */
        success: "#4A8C6E",
        warning: "#D49B3D",
        danger: "#C94444",
        info: "#C49B3D",

        /* Text levels */
        'text-primary': '#E4E1DB',
        'text-secondary': '#979189',
        'text-tertiary': '#68635C',
        'text-quaternary': '#56514A',

        /* Utility */
        panel: "rgba(255, 255, 255, 0.03)",
        border: "rgba(255, 255, 255, 0.06)",
        neoviolet: "#C49B3D",
        inkdark: "#181A1C",
        softwhite: "#E4E1DB",
      },
      boxShadow: {
        panel: "0 22px 48px rgba(0, 0, 0, 0.5)",
        neon: "0 0 0 1px rgba(139, 92, 246, 0.35), 0 0 20px rgba(139, 92, 246, 0.25)",
        violet: "0 0 0 1px rgba(139, 92, 246, 0.45), 0 0 20px rgba(139, 92, 246, 0.35)",
        'glow-accent': "0 0 20px rgba(139, 92, 246, 0.25)",
        'glass': "0 20px 48px rgba(0, 0, 0, 0.5)",
        'glass-sm': "0 8px 24px rgba(0, 0, 0, 0.35)",
        'neo': "3px 3px 6px rgba(0, 0, 0, 0.6), -3px -3px 6px rgba(30, 40, 60, 0.15)",
        'neo-inset': "inset 2px 2px 4px rgba(0, 0, 0, 0.6), inset -2px -2px 4px rgba(30, 40, 60, 0.15)",
      },
      backgroundImage: {
        holo: "radial-gradient(circle at 20% 0%, rgba(139,92,246,0.2), transparent 32%), radial-gradient(circle at 80% 0%, rgba(107,158,255,0.15), transparent 35%), linear-gradient(180deg, rgba(7,8,13,0.95), rgba(7,8,13,0.98))",
        'glass-gradient': "linear-gradient(160deg, rgba(20, 28, 48, 0.65) 0%, rgba(12, 16, 24, 0.75) 100%)",
        'telemetry': "linear-gradient(160deg, rgba(16, 24, 40, 0.7) 0%, rgba(10, 14, 22, 0.8) 100%)",
      },
      backdropBlur: {
        xs: '2px',
        glass: '8px',
        glassmd: '16px',
        glasslg: '24px',
        glassxl: '32px',
      },
      keyframes: {
        "hud-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 1px rgba(139,92,246,0.35), 0 0 14px rgba(139,92,246,0.18)" },
          "50%": { boxShadow: "0 0 0 1px rgba(139,92,246,0.6), 0 0 24px rgba(139,92,246,0.35)" },
        },
        "row-sheen": {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(120%)" },
        },
        "pulse-ring": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.7", transform: "scale(1.3)" },
        },
        "data-stream": {
          "0%": { opacity: "0.3", transform: "translateX(-100%)" },
          "50%": { opacity: "1", transform: "translateX(0)" },
          "100%": { opacity: "0.3", transform: "translateX(100%)" },
        },
        "count-up": {
          "from": { opacity: "0", transform: "translateY(8px)" },
          "to": { opacity: "1", transform: "translateY(0)" },
        },
        "glow-pulse": {
          "0%, 100%": { boxShadow: "0 0 8px rgba(139, 92, 246, 0.15)" },
          "50%": { boxShadow: "0 0 20px rgba(139, 92, 246, 0.3)" },
        },
        "fade-in": {
          "from": { opacity: "0" },
          "to": { opacity: "1" },
        },
      },
      animation: {
        "hud-pulse": "hud-pulse 2.8s ease-in-out infinite",
        "row-sheen": "row-sheen 1.6s ease",
        "pulse-ring": "pulse-ring 2s ease-in-out infinite",
        "data-stream": "data-stream 3s ease-in-out infinite",
        "count-up": "count-up 0.4s ease-out",
        "glow-pulse": "glow-pulse 2s ease-in-out infinite",
        "fade-in": "fade-in 0.3s ease-out",
      },
      zIndex: {
        'dropdown': '100',
        'sticky': '200',
        'nav': '300',
        'modal-bg': '400',
        'modal': '500',
        'toast': '600',
        'tooltip': '700',
        'max': '9999',
      },
    },
  },
  plugins: [],
};

export default config;
