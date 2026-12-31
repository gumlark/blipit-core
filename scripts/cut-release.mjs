import { names } from "./archives.mjs";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const write = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + "\n");

export function nextVersion(current, bump) {
  const index = ["major", "minor", "patch"].indexOf(bump);
  assert(index >= 0, "Choose major, minor or patch");
  assert.match(current, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const parts = current.split(".").map(Number);
  parts[index]++;
  parts.fill(0, index + 1);
  assert(parts.every(Number.isSafeInteger));
  return parts.join(".");
}

if (import.meta.main) {
  const check = (version) =>
    execFileSync(process.execPath, ["scripts/release.mjs"], {
      env: { ...process.env, VERSION: version },
    });
  const current = read("packages/core/package.json").version;
  check(current);
  const version = nextVersion(current, process.argv[2]);
  const lock = read("package-lock.json");
  const paths = names.map((name) => "packages/" + name);
  const changes = paths.map((path) => {
    const entry = lock.packages[path];
    const file = path + "/package.json";
    const pkg = read(file);
    assert(entry, "Missing lock entry for " + path);
    assert.equal(entry.name, pkg.name);
    assert.equal(entry.version, current, "Stale lockfile for " + path);
    entry.version = version;
    return [file, { ...pkg, version }];
  });
  for (const [file, pkg] of changes) write(file, pkg);
  write("package-lock.json", lock);
  check(version);
  console.log(version);
}
