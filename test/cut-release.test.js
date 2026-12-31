import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { nextVersion } from "../scripts/cut-release.mjs";

test("release choices increment one field and reset lower fields", () => {
  assert.equal(nextVersion("1.2.3", "major"), "2.0.0");
  assert.equal(nextVersion("1.2.3", "minor"), "1.3.0");
  assert.equal(nextVersion("0.12.9", "patch"), "0.12.10");
  assert.throws(() => nextVersion("0.12.0", "custom"));
  assert.throws(() => nextVersion("1.2.3-beta", "patch"));
});

test("cut updates only the six shared versions and rejects drift before writing", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "blipit-cut-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const copy = (file) => copyFileSync(file, join(cwd, file));
  const read = (file) => JSON.parse(readFileSync(join(cwd, file), "utf8"));
  mkdirSync(join(cwd, "scripts"));
  copy("scripts/cut-release.mjs");
  copy("scripts/release.mjs");
  copy("package-lock.json");
  const lock = read("package-lock.json");
  const paths = Object.keys(lock.packages).filter((path) => /^packages\/[^/]+$/.test(path));
  const expected = new Map();
  for (const path of paths) {
    mkdirSync(join(cwd, path), { recursive: true });
    const file = path + "/package.json";
    copy(file);
    const pkg = read(file);
    pkg.version = nextVersion(pkg.version, "minor");
    expected.set(file, pkg);
    lock.packages[path].version = pkg.version;
  }
  const run = () =>
    execFileSync(process.execPath, ["scripts/cut-release.mjs", "minor"], { cwd, stdio: "pipe" });
  writeFileSync(join(cwd, "package-lock.json"), JSON.stringify(lock));
  assert.throws(run);
  for (const file of expected.keys())
    assert.deepEqual(read(file), JSON.parse(readFileSync(file, "utf8")));
  copy("package-lock.json");
  run();
  assert.deepEqual(read("package-lock.json"), lock);
  for (const [file, pkg] of expected) assert.deepEqual(read(file), pkg);
});
