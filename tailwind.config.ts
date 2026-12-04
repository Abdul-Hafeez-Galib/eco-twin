import type { Config } from 'tailwindcss';

// Colors come from CSS variables in src/index.css, so light and dark mode share one palette.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'media',
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        card: v('card'),
        ink: v('ink'),
        muted: v('muted'),
        line: v('line'),
        brand: v('brand'),
        'brand-soft': v('brand-soft'),
        accent: v('accent'),
        bad: v('bad'),
        good: v('good'),
      },
      fontFamily: {
        sans: ['Inter', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        ar: ['"IBM Plex Sans Arabic"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl2: '1.125rem' },
      boxShadow: { card: '0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px rgb(31 42 39 / 0.06)' },
    },
  },
  plugins: [],
} satisfies Config;
