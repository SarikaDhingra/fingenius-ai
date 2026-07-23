/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          900: '#0E1E33',
          800: '#132A46',
          700: '#1C3654',
          600: '#28466A',
        },
        ledger: {
          50: '#F3F7F1',
          100: '#E4EEE1',
          200: '#CFE0C9',
          300: '#AFC9A6',
        },
        brass: {
          400: '#D1AA66',
          500: '#B98A3E',
          600: '#9C7231',
        },
        rust: {
          400: '#C1583F',
          500: '#B0492F',
          600: '#963B25',
        },
        sage: {
          500: '#4C8873',
          600: '#3F6E5E',
          700: '#33594C',
        },
        slate: {
          400: '#7C8D87',
          500: '#5B6B66',
          600: '#43524D',
          900: '#16211E',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'ui-serif', 'Georgia', 'serif'],
        body: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        card: '10px',
      },
      boxShadow: {
        paper: '0 1px 2px rgba(14, 30, 51, 0.04), 0 4px 16px rgba(14, 30, 51, 0.06)',
        'paper-lg': '0 2px 4px rgba(14, 30, 51, 0.05), 0 12px 32px rgba(14, 30, 51, 0.08)',
      },
      backgroundImage: {
        'ledger-lines': 'repeating-linear-gradient(to bottom, transparent, transparent 27px, rgba(63,110,94,0.08) 28px)',
      },
    },
  },
  plugins: [],
}
