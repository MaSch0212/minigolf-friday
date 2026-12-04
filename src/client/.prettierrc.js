module.exports = {
  ...require('@ngneers/prettier-config').default,
  tailwindAttributes: ['styleClass'],
  plugins: ['prettier-plugin-tailwindcss'],
};
