/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        wine: '#782b42',
        cream: '#f5eee4',
        charcoal: '#272527',
        sage: '#9bab9c',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 20px 60px rgba(39, 37, 39, .08)',
      },
    },
  },
  plugins: [],
}
