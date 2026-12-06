/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#17332b', leaf: '#12664f', sun: '#ffc43d', cream: '#fdf8e8', berry: '#c2366b', sky: '#bfe6ff' },
      fontFamily: { kid: ['Andika', '"Noto Sans Thai Looped"', 'sans-serif'] },
    },
  },
  plugins: [],
};
