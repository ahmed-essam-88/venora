import type { Config } from 'tailwindcss';
export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { ink: '#14110f', paper: '#faf7f2', sand: '#ece4d6', clay: '#b4573a', moss: '#4a5a45' },
    fontFamily: { serif: ['"Playfair Display"','Georgia','"Noto Naskh Arabic"','serif'], sans: ['Inter','system-ui','"Noto Sans Arabic"','sans-serif'] },
  } },
  plugins: [],
} satisfies Config;
