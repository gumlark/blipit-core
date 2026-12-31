import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { names } from "./archives.mjs";
const version = process.env.VERSION;
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
const dirs = readdirSync("packages", { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .filter(
    (name) =>
      JSON.parse(readFileSync(join("packages", name, "package.json"), "utf8")).private !== true,
  )
  .sort();
assert.deepEqual(dirs, names, "Update the release list when adding or removing a package.");
for (const name of names) {
  const pkg = JSON.parse(readFileSync(join("packages", name, "package.json"), "utf8"));
  assert.equal(pkg.name, "@gumlark/blipit-" + name);
  assert.equal(pkg.version, version, pkg.name + " has a different version.");
  assert.equal(pkg.license, "GPL-3.0-only");
}
console.log("All packages match v" + version);
