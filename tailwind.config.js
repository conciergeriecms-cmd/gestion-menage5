/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FAF7F2",
        ink: "#2B2B28",
        sage: {
          DEFAULT: "#5B7B6E",
          dark: "#3F5A4F",
          light: "#E4ECE8",
        },
        terracotta: {
          DEFAULT: "#C8694A",
          dark: "#A8523A",
          light: "#F3E2DA",
        },
        line: "#E8E2D6",
        sand: "#F1ECE2",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        body: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 2px 12px rgba(43, 43, 40, 0.06)",
        card: "0 4px 20px rgba(43, 43, 40, 0.08)",
      },
      borderRadius: {
        sm: "6px",
        md: "10px",
        lg: "16px",
      },
    },
  },
  plugins: [],
};
