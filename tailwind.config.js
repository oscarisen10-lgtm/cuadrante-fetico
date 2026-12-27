/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Color de la MARCA, sacado del logo (decisión de Óscar, 15-dic-2026; el mismo
        // que se usó en la app nueva): turquesa "azul cielo tirando a verde". Sustituye
        // al verde esmeralda de antes en cabecera, botones, títulos y fondos. El 600 es
        // el principal. El verde (emerald) queda SOLO para los tipos de día (jornada
        // trabajada, turno elegido), que siguen con sus colores de siempre.
        marca: {
          50: '#ecf9f8',
          100: '#cdeff0',
          200: '#a3e2e2',
          300: '#6fd0d3',
          400: '#3ec0c4',
          500: '#1fafbb',
          600: '#16a2b3',
          700: '#0e7f8f',
          800: '#0a6573',
          900: '#0a525d',
          950: '#05333a',
        },
      },
    },
  },
  plugins: [],
};
