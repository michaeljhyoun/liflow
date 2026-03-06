import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      screens: {
        'xs': '375px',
      },
      colors: {
        accent: '#e6d54f',
        card: '#1a1a1a',
        secondary: '#0a0a0a',
        tertiary: '#151515',
      },
      fontFamily: {
        satisfy: ['Satisfy', 'cursive'],
        inter: ['Inter', 'sans-serif'],
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s ease forwards',
        'slide-up': 'slideUp 0.3s ease forwards',
        'fade-in': 'fadeIn 0.3s ease forwards',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      boxShadow: {
        'yellow': '0 0 15px rgba(230, 213, 79, 0.3)',
        'yellow-lg': '0 0 25px rgba(230, 213, 79, 0.4)',
      },
    },
  },
  plugins: [],
};
export default config;
