import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const npm = (cwd, ...args) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });

const temp = mkdtempSync(join(tmpdir(), "blipit-config-"));
try {
  const [archive] = JSON.parse(
    npm(
      process.cwd(),
      "pack",
      "--workspace=@gumlark/blipit-config",
      "--pack-destination",
      temp,
      "--ignore-scripts",
      "--json",
    ),
  );
  for (const [eslint, js, plugin, keyRule] of [
    ["9.39.4", "9.39.4", "eslint-plugin-react@7.37.5", "jsx-key"],
    ["10.17.0", "10.0.1", "eslint-plugin-react-x@5.30.10", "no-missing-key"],
  ]) {
    const cwd = mkdtempSync(join(temp, "consumer-"));
    writeFileSync(join(cwd, "package.json"), JSON.stringify({ private: true, type: "module" }));
    npm(
      cwd,
      "install",
      "--strict-peer-deps",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      join(temp, archive.filename),
      "eslint@" + eslint,
      "@eslint/js@" + js,
      "typescript@5.9.3",
      plugin,
    );
    npm(cwd, "ls", "--all");
    const [name] = plugin.split("@");
    writeFileSync(
      join(cwd, "eslint.config.js"),
      `
      import base, {browser} from "@gumlark/blipit-config/eslint";
      import react from "${name}";
      export default [...base, browser, {
        files: ["**/*.tsx"],
        plugins: { react },
        rules: { "react/${keyRule}": "error" },
      }];
    `,
    );
    const check = (file, source, expected) => {
      writeFileSync(join(cwd, file), source);
      const run = execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `
        import { ESLint } from "eslint";
        import js from "@eslint/js";
        const [result] = await new ESLint().lintFiles(["${file}"]);
        console.log(JSON.stringify([ESLint.version, js.meta.version, result.messages.map(m => m.ruleId).sort()]));
      `,
        ],
        { cwd, encoding: "utf8" },
      );
      assert.deepEqual(JSON.parse(run), [eslint, js, expected]);
    };
    check("example.ts", "export const value: number = 1;", []);
    check("example.ts", "export const value: any = 1;", ["@typescript-eslint/no-explicit-any"]);
    check(
      "List.tsx",
      `
      import { useState } from "react";
      export function List({items}: {items: string[]}) {
        const [active] = useState(true);
        return active && items.map(item => <span key={item}>{item}</span>);
      }
    `,
      [],
    );
    check(
      "List.tsx",
      `
      import { useState } from "react";
      export function List({items}: {items: string[]}) {
        if (items.length) useState(true);
        return items.map(item => <span>{item}</span>);
      }
    `,
      ["react-hooks/rules-of-hooks", "react/" + keyRule],
    );
    console.log("Packed config passed on ESLint", eslint);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
