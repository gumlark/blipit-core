# @gumlark/blipit-config

Use ESLint 10, TypeScript 5.9 and Prettier 3. Keep aliases, platform globals, generated output paths and project-specific checks in the consumer.

- Extend `@gumlark/blipit-config/browser.json` for browser React projects or `@gumlark/blipit-config/tsconfig.json` for the neutral base.
- In prettier.config.mjs use `export { default } from "@gumlark/blipit-config/prettier";`.
- For eslint.config.mjs import the flat config with `import base, { browser } from "@gumlark/blipit-config/eslint";` and `export default [...base, browser];`. For servers use the named node preset in place of browser.

GPL-3.0-only.
