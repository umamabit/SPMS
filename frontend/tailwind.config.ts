import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pine: { DEFAULT: '#12352E', 900: '#0C2621', 800: '#12352E', 700: '#1C4A40', 600: '#28604F', 100: '#DCE7E1', 50: '#EEF3F0' },
        field: '#F2F5F1',
        line: '#CCD8D1',
        plot: { available: '#3E8E5E', booked: '#D4A03A', sold: '#93A39C', reserved: '#6B8FB5' },
        gold: { DEFAULT: '#D4A03A', 600: '#B7862A', 100: '#F6EBD3' },
      },
      fontFamily: {
        display: ['"Young Serif"', 'Georgia', 'serif'],
        sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
