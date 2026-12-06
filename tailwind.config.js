/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './en/**/*.html', './src/**/*.{html,js}'],
  theme: {
    extend: {
      colors: {
        axa: {
          bordeaux: '#6B1426',
          cream: '#F7E396',
          purple: '#9E3B50',
          white: '#FFFFFF',
          alt: '#FAF8F8',
          ink: '#1E1B1C',
        },
      },
      fontFamily: {
        display: ['Montserrat', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        control: '4px',
        card: '6px',
      },
    },
  },
  plugins: [],
};
