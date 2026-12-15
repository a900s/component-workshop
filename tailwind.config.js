/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        sea: {
          50: "#eef9f8",
          100: "#d5f0ee",
          300: "#6fc4bc",
          500: "#1f8f86",
          700: "#0f5c56",
          900: "#0a3330",
        },
        sand: {
          100: "#fff4df",
          300: "#f0c98a",
          500: "#d9a04a",
        },
        reef: {
          400: "#ff7a59",
          600: "#e24d2c",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: {
        island: "0 18px 50px rgba(10, 51, 48, 0.18)",
      },
      backgroundImage: {
        lagoon:
          "radial-gradient(circle at 20% 20%, #7fd4cc 0%, transparent 42%), radial-gradient(circle at 85% 10%, #ffe3a8 0%, transparent 35%), linear-gradient(160deg, #0f5c56 0%, #1f8f86 45%, #0a3330 100%)",
      },
    },
  },
  plugins: [],
};
