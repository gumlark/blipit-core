import { test } from "node:test";
import assert from "node:assert/strict";
import { problems } from "../scripts/archives.mjs";

const pkg = {
  name: "@gumlark/blipit-tv",
  version: "1.2.3",
  license: "GPL-3.0-only",
  repository: {
    url: "git+https://github.com/gumlark/blipit-core.git",
    directory: "packages/tv",
  },
};
function check(extra = {}, manifest = {}) {
  const files = {
    LICENSE: "GPL",
    "index.js": 'export * from "./Home/index.js";',
    "README.md": "Write to hello@gumlark.com",
    "package.json": JSON.stringify({ ...pkg, ...manifest }),
    "dist/index.js": "export {}",
    ...extra,
  };
  return problems("tv", "1.2.3", Object.keys(files), (file) => files[file]);
}

test("a clean package passes", () => {
  const ranges = { a: "1.2.3", b: "^10.0.0", c: ">=18 <20", d: "^1.0.0 || ~2.1.0-beta.1" };
  assert.deepEqual(check({}, { dependencies: ranges, peerDependencies: ranges }), []);
  assert.deepEqual(check({ "tv.css": "", "dist/Home/index.d.ts": "", "brand/logo.svg": "" }), []);
});
test("files that don't belong in a package are named", () => {
  for (const file of [
    ".env",
    ".npmrc",
    "dist/.env.js",
    "dist/index.js.map",
    "src/index.ts",
    "test/browser.js",
    "physics.test.js",
    "backup.json",
    "tsconfig.json",
    "notes.md",
    "shot.png",
    "node_modules/x/index.js",
  ])
    assert.deepEqual(check({ [file]: "" }), [`${file} doesn't belong in the package`]);
});
test("tokens, keys and personal details are caught in any file", () => {
  const long = "a1B2".repeat(10);
  for (const text of [
    "npm_" + long,
    "ghp_" + long,
    "phc_" + long,
    "-----BEGIN RSA " + "PRIVATE KEY-----",
    "/home/" + "someone/project",
    "C:\\Users\\" + "someone",
    "C:\\\\Users\\\\" + "someone",
    "someone@" + "example.com",
  ])
    assert.equal(check({ "dist/index.js": text }).length, 1, text);
});
test("a package that waits for its owner's word stays private", () => {
  const files = {
    LICENSE: "",
    "README.md": "",
    "package.json": JSON.stringify({
      ...pkg,
      name: "@gumlark/blipit-voices",
      repository: { ...pkg.repository, directory: "packages/voices" },
    }),
  };
  const read = (file) => files[file];
  assert.deepEqual(problems("voices", "1.2.3", Object.keys(files), read), [
    "it isn't marked private",
  ]);
});
test("a wrong manifest is caught", () => {
  for (const change of [
    { version: "1.2.4" },
    { name: "@gumlark/other" },
    { private: true },
    { license: "MIT" },
    { repository: { ...pkg.repository, url: "git+https://github.com/somebody/fork.git" } },
    { repository: { url: pkg.repository.url } },
    { publishConfig: { registry: "https://example.com" } },
    { dependencies: { other: "git+https://github.com/somebody/other.git" } },
    { dependencies: { other: "somebody/other" } },
    { optionalDependencies: { other: "file:../other" } },
    { peerDependencies: { other: "https://example.com/other.tgz" } },
    { scripts: { postinstall: "node run.js" } },
  ])
    assert.equal(check({}, change).length, 1, JSON.stringify(change));
});
