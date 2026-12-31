// Checks that a package archive holds only what a player-facing package needs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

export const names = ["components", "config", "core", "physics", "saves", "tv", "voices"];
export const baseballNames = ["voices-baseball", "voices-baseball-names", "voices-baseball-extra"];
export const archiveName = (name, version) => `gumlark-blipit-${name}-${version}.tgz`;

const required = ["LICENSE", "README.md", "package.json"];
const plain = /^(brand\/|dist\/)?([\w-]+\/)*[\w.-]+\.(js|d\.ts|css|svg)$/;
const documents = /^((dist\/)?brand\/)?README\.md$/;
const json = { config: ["browser.json", "tsconfig.json"] };
const unwanted = /(^|\/)(\.|node_modules\/|tests?\/)|\.(test|spec|stories)\.|\.map$/;
const suspicious = {
  "a private key": /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  "an access token":
    /\b(npm_[A-Za-z0-9]{30,}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|ph[cx]_[A-Za-z0-9]{30,}|sk-[\w-]{30,}|AKIA[A-Z0-9]{16})/,
  "a path from somebody's computer": /\/home\/\w|\/Users\/\w|[A-Za-z]:\\{1,2}[Uu]sers\\/,
  "a personal email address": /[\w.+-]+@(?!gumlark\.com\b)[\w-]+\.(com|net|org|dev|io|app)\b/i,
};

/** Returns what is wrong with these files, as sentences. An empty list means the package is fine. */
export function problems(name, version, files, read) {
  const found = [];
  for (const file of required) if (!files.includes(file)) found.push(`${file} is missing`);
  for (const file of files) {
    const known =
      required.includes(file) ||
      documents.test(file) ||
      (plain.test(file) && !unwanted.test(file)) ||
      json[name]?.includes(file);
    if (!known) found.push(`${file} doesn't belong in the package`);
    const text = read(file);
    for (const [what, pattern] of Object.entries(suspicious))
      if (pattern.test(text)) found.push(`${file} contains ${what}`);
  }
  if (!files.includes("package.json")) return found;
  const pkg = JSON.parse(read("package.json"));
  const repository = "git+https://github.com/gumlark/blipit-core.git";
  if (pkg.name !== `@gumlark/blipit-${name}`) found.push(`the name is ${pkg.name}`);
  if (pkg.version !== version) found.push(`the version is ${pkg.version}`);
  if (pkg.private) found.push("it is marked private");
  if (pkg.license !== "GPL-3.0-only") found.push(`the license is ${pkg.license}`);
  // npm refuses a trusted publisher when this address differs from the workflow's repository.
  if (pkg.repository?.url !== repository) found.push("the repository address is wrong");
  if (pkg.repository?.directory !== `packages/${name}`)
    found.push("the repository directory is wrong");
  // npm obeys these settings, so they could send the package to another server or make it private.
  if (pkg.publishConfig) found.push("it has a publishConfig");
  for (const group of ["dependencies", "optionalDependencies", "peerDependencies"])
    for (const [dependency, range] of Object.entries(pkg[group] ?? {}))
      if (!/^[\w.^~<>=| *-]+$/.test(range)) found.push(`${dependency} doesn't come from npm`);
  for (const script of ["preinstall", "install", "postinstall", "prepare"])
    if (pkg.scripts?.[script]) found.push(`it would run "${script}" on a player's computer`);
  return found;
}

// tar runs inside the folder, because some versions take the colon in C:\ for a server name.
const tar = (dir, ...args) =>
  execFileSync("tar", args, { cwd: dir, encoding: "utf8", maxBuffer: 2 ** 26 });

export function checkArchive(dir, name, version) {
  const file = archiveName(name, version);
  const entries = tar(dir, "-tzf", file).trim().split(/\r?\n/);
  for (const entry of entries) assert.match(entry, /^package\/[^\\]+$/, file + ": " + entry);
  const files = entries.map((entry) => entry.slice("package/".length));
  const read = (path) => tar(dir, "-xzOf", file, "package/" + path);
  if (baseballNames.includes(name)) {
    // No installation or execution of downloaded package code in the staging job.
    const meta = JSON.parse(read("package.json"));
    assert.equal(meta.name, "@gumlark/blipit-" + name);
    assert.equal(meta.version, version);
    assert.equal(meta.license, "GPL-3.0-only");
    assert.equal(meta.repository.url, "git+https://github.com/gumlark/blipit-core.git");
    for (const field of [
      "private",
      "scripts",
      "publishConfig",
      "dependencies",
      "optionalDependencies",
      "peerDependencies",
      "bundledDependencies",
    ])
      assert.ok(!Object.hasOwn(meta, field), field);
    const list = JSON.parse(read("voices.json"));
    const stems = new Set([
      ...Object.values(list.clips).flatMap(Object.values),
      ...Object.values(list.alternates ?? {})
        .flatMap(Object.values)
        .flat(),
    ]);
    assert.ok(stems.size);
    for (const stem of stems) assert.match(stem, /^[a-zA-Z0-9_-]+$/);
    const metadata = [...required, "voices.json", "index.js"];
    assert.deepEqual(
      files.slice().sort(),
      [...metadata, ...Array.from(stems, (stem) => "audio/" + stem + ".mp3")].sort(),
    );
    for (const path of metadata) {
      const text = read(path);
      for (const pattern of Object.values(suspicious)) assert.doesNotMatch(text, pattern, path);
    }
    assert.match(read("LICENSE"), /GNU GENERAL PUBLIC LICENSE/);
    assert.match(
      read("index.js"),
      /^\/\*\* The folder of this pack, for copyVoices\. \*\/\nexport default new URL\("\.", import\.meta\.url\);\n$/,
    );
  } else assert.deepEqual(problems(name, version, files, read), [], file);
  return files;
}
