/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0A0D14',
        card: '#131824',
        cardHover: '#1A2132',
        limeAccent: '#C6F432',
        limeSoft: 'rgba(198, 244, 50, 0.14)',
        electricBlue: '#38BDF8',
        warmOrange: '#FB923C',
        roseAlert: '#FB7185',
      },
      borderRadius: {
        bento: '20px',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 28px rgba(198, 244, 50, 0.18)',
        card: '0 10px 30px rgba(0, 0, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
