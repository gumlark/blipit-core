import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  readFileSync,
  rmSync,
  writeFileSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { names } from "../scripts/archives.mjs";

test("Nx cuts only public packages and prepends changes since the shared tag", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "blipit-cut-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const copy = (file) => copyFileSync(file, join(cwd, file));
  const write = (file, data) =>
    writeFileSync(join(cwd, file), JSON.stringify(data, null, 2) + "\n");
  const read = (file) => JSON.parse(readFileSync(join(cwd, file), "utf8"));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  mkdirSync(join(cwd, "scripts"));
  for (const path of [
    "scripts/cut-release.mjs",
    "scripts/release.mjs",
    "scripts/archives.mjs",
    "package.json",
    "package-lock.json",
    "nx.json",
    ".gitignore",
  ])
    copy(path);
  symlinkSync(resolve("node_modules"), join(cwd, "node_modules"), "junction");
  const lock = read("package-lock.json");
  const local = { name: "internal", private: true, version: "9.9.9" };
  mkdirSync(join(cwd, "packages/internal"), { recursive: true });
  write("packages/internal/package.json", local);
  lock.packages["packages/internal"] = { ...local };
  write("package-lock.json", lock);
  const expected = new Map();
  for (const name of names) {
    const path = "packages/" + name;
    mkdirSync(join(cwd, path), { recursive: true });
    const file = path + "/package.json";
    copy(file);
    expected.set(file, read(file));
  }
  const current = read("packages/core/package.json").version;
  const [major, minor] = current.split(".").map(Number);
  const version = major + "." + (minor + 1) + ".0";
  const run = (bump) =>
    execFileSync(process.execPath, ["scripts/cut-release.mjs", bump], {
      cwd,
      stdio: "pipe",
      env: { ...process.env, NX_DAEMON: "false", NX_NO_CLOUD: "true", NX_WORKSPACE_ROOT_PATH: cwd },
    });
  git("init", "-q");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("config", "commit.gpgsign", "false");
  git("config", "tag.gpgsign", "false");
  git("remote", "add", "origin", "https://github.com/gumlark/blipit-core.git");
  writeFileSync(join(cwd, "CHANGELOG.md"), "# Changelog\n\n## Previous notes\n");
  git("add", "packages", "CHANGELOG.md", "package.json", "package-lock.json");
  git("commit", "-qm", "Old change");
  assert.throws(() => run("custom"), /Choose patch/);
  const stale = structuredClone(lock);
  stale.packages["packages/tv"].version = "0.0.0";
  write("package-lock.json", stale);
  assert.throws(() => run("minor"), /Stale lockfile/);
  write("package-lock.json", lock);
  write("packages/internal/package.json", { ...local, private: false });
  assert.throws(() => run("minor"), /Update the release list/);
  write("packages/internal/package.json", local);
  assert.throws(() => run("minor"), /merge-base/);
  assert.equal(git("diff", "--name-only"), "");
  git("tag", "v" + current);
  git("commit", "--allow-empty", "-qm", "Improve controls (#23)");
  git("commit", "--allow-empty", "-qm", "fix: handle saves");
  const head = git("rev-parse", "HEAD");
  try {
    run("minor");
  } catch (error) {
    throw new Error(error.stdout.toString() + error.stderr.toString(), { cause: error });
  }
  assert.equal(git("rev-parse", "HEAD"), head);
  assert.equal(git("tag"), "v" + current);
  assert.equal(git("diff", "--cached", "--name-only"), "");
  for (const [file, pkg] of expected) {
    assert.deepEqual(read(file), { ...pkg, version });
    lock.packages[file.replace("/package.json", "")].version = version;
  }
  assert.deepEqual(read("package-lock.json"), lock);
  assert.deepEqual(read("packages/internal/package.json"), local);
  const notes = readFileSync(join(cwd, "CHANGELOG.md"), "utf8");
  assert(notes.includes(version), notes);
  assert.match(notes, /Improve controls/);
  assert.match(notes, /handle saves/);
  assert.doesNotMatch(notes, /Old change/);
  assert(notes.indexOf(version) < notes.indexOf("Previous notes"));
});
