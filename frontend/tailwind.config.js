/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  // Preflight is disabled: this app is mid-migration from MUI to Radix+Tailwind,
  // and Tailwind's CSS reset would fight with MUI's CssBaseline on the
  // not-yet-migrated pages. Re-enable once MUI is fully removed.
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#5D87FF',
          light: '#ECF2FF',
          dark: '#4570EA',
        },
        secondary: {
          DEFAULT: '#49BEFF',
          light: '#E8F7FF',
          dark: '#23afdb',
        },
        success: {
          DEFAULT: '#13DEB9',
          light: '#E6FFFA',
          dark: '#02b3a9',
        },
        warning: {
          DEFAULT: '#FFAE1F',
          light: '#FEF5E5',
          dark: '#ae8e59',
        },
        danger: {
          DEFAULT: '#FA896B',
          light: '#FDEDE8',
          dark: '#f3704d',
        },
        surface: {
          DEFAULT: '#ffffff',
          dark: '#171F2C',
        },
        canvas: {
          DEFAULT: '#f8fafc',
          dark: '#101722',
        },
      },
      borderRadius: {
        pill: '999px',
      },
      keyframes: {
        'accordion-down': { from: { height: '0' }, to: { height: 'var(--radix-accordion-content-height)' } },
        'accordion-up': { from: { height: 'var(--radix-accordion-content-height)' }, to: { height: '0' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-down': { from: { opacity: 0, transform: 'translateY(-4px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'fade-in': 'fade-in 0.15s ease-out',
        'slide-down': 'slide-down 0.15s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
