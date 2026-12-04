module.exports = {
  ...require('@ngneers/prettier-config').default,
  tailwindStylesheet: './src/tailwind.css',
  tailwindAttributes: ['styleClass'],
  plugins: ['prettier-plugin-tailwindcss'],
};
