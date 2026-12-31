import config, { node, browser } from "@gumlark/blipit-config/eslint";
export default [
  { ignores: ["storybook-static/**", ".nx/**"] },
  ...config,
  node,
  { ...browser, files: ["packages/components/react.js"] },
  {
    ...browser,
    files: ["test/*.jsx", "stories/*.jsx", ".storybook/*.jsx"],
    languageOptions: { ...browser.languageOptions, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z]" }] },
  },
];
