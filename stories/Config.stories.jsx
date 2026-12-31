import { Example } from "./Example";
export default { title: "Config/Tooling" };
export const Presets = {
  args: { config: "TypeScript" },
  argTypes: { config: { control: "radio", options: ["TypeScript", "ESLint", "Prettier"] } },
  render: ({ config }) => (
    <Example
      from="config"
      name="Presets"
      title="Project setup"
      description="Pick a tool in Controls to see its configuration. These presets support ESLint 9.39.4 or 10 with the matching @eslint/js major, TypeScript 5.9 and Prettier 3."
      code={
        {
          TypeScript:
            '{\n  "extends": "@gumlark/blipit-config/browser.json",\n  "include": ["src"]\n}',
          ESLint:
            'import base, { browser } from "@gumlark/blipit-config/eslint";\nexport default [...base, browser];',
          Prettier: 'export { default } from "@gumlark/blipit-config/prettier";',
        }[config]
      }
      note="Run lint, format, type and accessibility checks in every consuming project. Keep each game’s import restrictions and package boundaries in its local config."
    >
      <pre className="snippet">
        npm install -D @gumlark/blipit-config eslint@10 @eslint/js@10 typescript@5.9 prettier@3
      </pre>
      <strong>
        {
          {
            TypeScript: "tsconfig.json",
            ESLint: "eslint.config.mjs",
            Prettier: "prettier.config.mjs",
          }[config]
        }
      </strong>
    </Example>
  ),
};
