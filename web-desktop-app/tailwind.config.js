/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        candles: {
          cream: '#FAF7F2',
          surface: '#FFFFFF',
          gold: '#C5A059',
          goldDark: '#A8853F',
          blush: '#E8C4C4',
          charcoal: '#2C2C2C',
          whatsapp: '#25D366',
          line: '#EDE4D6',
        },
      },
      fontFamily: {
        sans: ['Cairo', 'Tajawal', 'Segoe UI', 'Tahoma', 'sans-serif'],
      },
      boxShadow: {
        card: '0 8px 24px rgba(44, 44, 44, 0.06)',
      },
    },
  },
  plugins: [],
};
