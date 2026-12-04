const { addDynamicIconSelectors } = require('@iconify/tailwind');
const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  corePlugins: { preflight: false },
  darkMode: 'selector',
  theme: {
    screens: {
      xs: '20rem',
    },
    extend: {
      fontSize: {
        '2xs': ['0.625rem', '0.875rem'],
      },
      boxShadow: {
        focus: '0 0 0 0.2rem',
      },
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#ffffff',
      black: '#000000',
      'surface-a': 'var(--jig-color-background)',
      'surface-b': 'var(--jig-color-surface-50)',
      'surface-c': 'var(--app-surface-c)',
      'surface-d': 'var(--jig-color-border)',
      'surface-50': 'var(--app-surface-50)',
      'surface-100': 'var(--jig-color-surface-100)',
      'text-color': 'var(--jig-color-text)',
      primary: 'var(--jig-color-primary-500)',
      'primary-text': 'var(--jig-color-primary-500-contrast)',
      danger: 'var(--jig-color-error-500)',
      warning: 'var(--jig-color-warning-500)',
      'blue-500': '#3b82f6',
      'green-100': '#dcfce7',
      'green-200': '#bbf7d0',
      'green-500': '#22c55e',
      'green-900': '#14532d',
      'red-500': '#ef4444',
      'yellow-400': '#facc15',
      'yellow-500': '#eab308',
    },
  },
  plugins: [
    addDynamicIconSelectors({
      prefix: 'i',
      overrideOnly: true,
    }),

    plugin(function ({ addUtilities }) {
      addUtilities({
        '.absolute-center': {
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
        },
        '.absolute-center-x': {
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
        },
        '.absolute-center-y': {
          position: 'absolute',
          top: '50%',
          transform: 'translateY(-50%)',
        },
      });
    }),
  ],
};
