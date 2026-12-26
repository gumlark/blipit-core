import config, { node, browser } from "@gumlark/blipit-config/eslint";
export default [
  ...config,
  node,
  { ...browser, files: ["packages/components/react.js"] },
  {
    ...browser,
    files: ["test/*.jsx"],
    languageOptions: { ...browser.languageOptions, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z]" }] },
  },
];
