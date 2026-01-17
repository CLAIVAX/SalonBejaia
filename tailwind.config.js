/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: '#006837', // Algerian Green
                secondary: '#D2232A', // Algerian Red (optional)
                accent: '#C59D5F', // Gold/Sand
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
                arabic: ['Cascadia Code', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
