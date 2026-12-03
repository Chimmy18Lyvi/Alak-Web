/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts,scss}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontWeight: {
        300: '300',
        400: '400',
        500: '500',
        600: '600',
        700: '700',
        800: '800',
      },
      colors: {
        cream: {
          DEFAULT: '#FAF7F2',
          light: '#FFFDF9',
          surface: '#F2EDE5',
          divider: '#F0E8DC',
        },
        terracotta: {
          DEFAULT: '#D97736',
          dark: '#C0601E',
          soft: '#FEF3E2',
          tint: '#FEF8F0',
          border: '#F5C88A',
          text: '#9A4F1A',
        },
        coral: {
          DEFAULT: '#E06D53',
        },
        amber: {
          alert: '#E08738',
          hover: '#C97030',
        },
        sage: {
          DEFAULT: '#2E5A44',
          dark: '#245038',
          mid: '#4E7C59',
          light: '#7AAB89',
          soft: '#E8F5ED',
          tint: '#EAF2EC',
          border: '#B8DCCA',
        },
        charcoal: {
          DEFAULT: '#2B2B2B',
          light: '#4A4A4A',
        },
        muted: {
          DEFAULT: '#8C7B6B',
          thumb: '#C4B5A5',
          thumbHover: '#9E8E7E',
        },
        border: {
          DEFAULT: '#E8DDD0',
          warm: '#DDD4C8',
          input: '#E0D5C5',
        },
        danger: {
          DEFAULT: '#C0392B',
          dark: '#A93226',
          text: '#9B2B2B',
          soft: '#FDECEA',
          border: '#F5B8B8',
        },
      },
    },
  },
  plugins: [],
};
