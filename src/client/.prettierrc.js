/**
 * @see https://prettier.io/docs/configuration
 * @type {import("prettier").Config}
 */
module.exports = {
  trailingComma: 'es5',
  tabWidth: 2,
  semi: true,
  singleQuote: true,
  printWidth: 100,
  useTabs: false,
  arrowParens: 'avoid',
  bracketSameLine: false,
  jsxSingleQuote: true,
  htmlWhitespaceSensitivity: 'css',
  endOfLine: 'auto',
  bracketSpacing: true,
  tailwindStylesheet: './src/tailwind.css',
  tailwindAttributes: ['styleClass'],
  plugins: ['prettier-plugin-tailwindcss'],
};
