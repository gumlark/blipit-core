# @gumlark/blipit-config

Use ESLint 9.39.4 or later in the 9 series, or ESLint 10. Install the matching major of `@eslint/js` alongside ESLint, TypeScript 5.9 and Prettier 3. For example, pair `eslint@9.39.4` with `@eslint/js@9.39.4`, or `eslint@10` with `@eslint/js@10`.

The preset provides the React Hooks rules. Use its plugin registration when adding your own rule settings. Choose a React plugin compatible with your ESLint version. Keep aliases, platform globals, generated output paths and project-specific checks in the consumer.

- Extend `@gumlark/blipit-config/browser.json` for browser React projects or `@gumlark/blipit-config/tsconfig.json` for the neutral base.
- In prettier.config.mjs use `export { default } from "@gumlark/blipit-config/prettier";`.
- For eslint.config.mjs import the flat config with `import base, { browser } from "@gumlark/blipit-config/eslint";` and `export default [...base, browser];`. For servers use the named node preset in place of browser.

GPL-3.0-only.
