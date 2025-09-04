/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx,js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#FAFAFC',
        surface: '#FFFFFF',
        border: '#E5E7EB',
        ink: {
          900: '#0F172A',
          700: '#334155',
          600: '#475569',
        },
        brand: {
          50: '#eef8ff',
          100: '#d9eeff',
          200: '#b9e0ff',
          300: '#8ccaff',
          400: '#54adff',
          500: '#2a8cff',
          600: '#1b6ce6',
          700: '#1756b8',
          800: '#164a94',
          900: '#163f78',
        },
      },
      transitionProperty: {
        width: 'width',
        spacing: 'margin,padding',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 300ms ease-out both',
        'slide-in': 'slide-in 300ms ease-out both',
        shimmer: 'shimmer 2.4s linear infinite',
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'Noto Sans',
          'Apple Color Emoji',
          'Segoe UI Emoji',
        ],
      },
    },
  },
  plugins: [],
};
