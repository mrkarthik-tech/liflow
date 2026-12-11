/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        obsidian: '#0D0D0F',
        card: '#18181C',
        cardHover: '#202026',
        lilac: '#E5C6F6',
        periwinkle: '#C6D8F6',
        ink: '#141417',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '1.75rem',
      },
    },
  },
  plugins: [],
}
