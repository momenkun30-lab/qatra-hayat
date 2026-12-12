import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#C81E3A', deep: '#9E1530', glow: '#FF4D5E', blush: '#FDECEE' },
        paper: '#FAF8F7',
        mist: '#F1EFEE',
        line: '#E6E2E0',
        ink: { DEFAULT: '#1D1B1C', soft: '#6B6466' },
        ok: { DEFAULT: '#1F8A5B', soft: '#E7F4EE' },
        wait: { DEFAULT: '#B26B00', soft: '#FBF1E1' },
        nile: { DEFAULT: '#0F6E6E', soft: '#E4F1F1' },
      },
      fontFamily: {
        sans: ['var(--font-plex)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(29,27,28,0.04), 0 8px 24px -12px rgba(29,27,28,0.12)',
        glow: '0 10px 30px -10px rgba(200,30,58,0.45)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.55' },
          '50%': { transform: 'scale(1.08)', opacity: '0.85' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.2,0.8,0.2,1) both',
        breathe: 'breathe 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
