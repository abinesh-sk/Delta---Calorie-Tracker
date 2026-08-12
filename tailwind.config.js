/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#0B0D10',
          900: '#111418',
          850: '#14171C',
          800: '#1A1E24',
          700: '#252A31',
          600: '#363C45',
          500: '#4B525C'
        },
        paper: {
          100: '#F3F1EC',
          300: '#C9C7C0',
          500: '#8B9099'
        },
        ember: {
          300: '#F8C57A',
          400: '#F2A93B',
          500: '#E08E23',
          600: '#B96F16'
        },
        sage: {
          300: '#A9D8C4',
          400: '#7DBE9F',
          500: '#569A7B'
        },
        rust: {
          400: '#D96C5B',
          500: '#C2543F'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      boxShadow: {
        soft: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 8px 24px -12px rgba(0,0,0,0.6)'
      }
    }
  },
  plugins: []
}
