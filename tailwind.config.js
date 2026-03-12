/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: {
          primary: '#0A0A0F',
          secondary: '#111118',
          tertiary: '#1A1A24',
        },
        surface: {
          glass: 'rgba(255,255,255,0.05)',
        },
        accent: {
          primary: '#6C63FF',
          secondary: '#FF6B6B',
          green: '#00D4A0',
          amber: '#FFB547',
        },
        text: {
          primary: '#F0F0F8',
          secondary: '#8888AA',
          tertiary: '#4A4A66',
        },
        border: {
          subtle: 'rgba(255,255,255,0.08)',
        },
      },
      borderRadius: {
        card: 20,
        button: 14,
        pill: 100,
        tabbar: 28,
      },
      spacing: {
        1: 4,
        4: 16,
        5: 20,
      },
    },
  },
  plugins: [],
};

