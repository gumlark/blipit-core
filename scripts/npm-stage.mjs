// Puts the seven archives of a GitHub Release up for approval on npm. See docs/npm.md.
//   node scripts/npm-stage.mjs 0.11.1                    checks them and sends nothing
//   node scripts/npm-stage.mjs 0.11.1 --stage            puts them up for approval
//   node scripts/npm-stage.mjs 0.11.1 --stage --only=tv  continues after a failure
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { archiveName, baseballNames, checkArchive, names as sharedNames } from "./archives.mjs";

const [version, ...options] = process.argv.slice(2);
assert.match(version ?? "", /^\d+\.\d+\.\d+$/, "Give the version, such as 0.11.1");
const baseball = options.includes("--baseball");
const names = baseball ? baseballNames : sharedNames;
let stage = false;
let chosen = names;
for (const option of options) {
  if (option === "--baseball") continue;
  if (option === "--stage") stage = true;
  else if (option.startsWith("--only=")) chosen = option.slice(7).split(",");
  else throw new Error("Unknown option " + option);
}
for (const name of chosen) assert.ok(names.includes(name), "Unknown package " + name);

const digest = (bytes, algorithm, encoding) => createHash(algorithm).update(bytes).digest(encoding);
const release = `https://github.com/gumlark/blipit-core/releases/download/${baseball ? "voices-baseball-" : ""}v${version}/`;
async function download(file) {
  const response = await fetch(release + file);
  if (!response.ok) throw new Error(`${file} is not in the GitHub Release (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

const dir = mkdtempSync(join(tmpdir(), "blipit-npm-"));
// Every value in these commands is checked above. npm is a .cmd file on Windows and needs a shell.
const npm = (args, stdio = ["ignore", "pipe", "pipe"]) =>
  execSync("npm " + args, { cwd: dir, encoding: "utf8", stdio });

/** The published archive's integrity, or null when npm doesn't have this version. */
function published(name) {
  try {
    return JSON.parse(
      npm(`view @gumlark/blipit-${name}@${version} dist.integrity --json`) || "null",
    );
  } catch (error) {
    if (/E404/.test(error.stderr + error.stdout)) return null;
    throw error;
  }
}

function signedIn() {
  try {
    return npm("whoami").trim();
  } catch {
    throw new Error("Nothing was sent. Sign in with `npm login` first.");
  }
}

try {
  const [major, minor] = npm("--version").trim().split(".").map(Number);
  assert.ok(major > 11 || (major === 11 && minor >= 15), "This needs npm 11.15 or newer");

  // Check everything first, so that a bad archive stops the release before anything is sent.
  const sums = (await download("SHA256SUMS")).toString("utf8").trim().split("\n");
  assert.equal(sums.length, names.length, "SHA256SUMS lists a different number of archives");
  const waiting = [];
  for (const name of names) {
    const file = archiveName(name, version);
    const bytes = await download(file);
    assert.ok(sums.includes(`${digest(bytes, "sha256", "hex")}  ${file}`), "Wrong sum: " + file);
    if (baseball) assert.ok(bytes.length < 50 * 1024 * 1024, "Recording pack too large");
    writeFileSync(join(dir, file), bytes);
    const files = checkArchive(dir, name, version);
    console.log(`✓ ${file}: ${files.length} files, ${Math.ceil(bytes.length / 1024)} KB`);
    if (!chosen.includes(name)) continue;
    const integrity = published(name);
    if (integrity === null) waiting.push(file);
    else {
      assert.equal(
        integrity,
        "sha512-" + digest(bytes, "sha512", "base64"),
        "npm differs: " + file,
      );
      console.log("  already on npm, the same archive");
    }
  }

  if (!stage) console.log(`Checked. Nothing was sent. ${waiting.length} would go to npm.`);
  else {
    if (!process.env.GITHUB_ACTIONS) console.log("Signed in to npm as " + signedIn());
    for (const file of waiting) {
      // Without --tag, npm refuses to move "latest" back to an older version.
      npm(`stage publish ./${file} --access public --ignore-scripts`, "inherit");
    }
    console.log("Now approve them on npmjs.com, under Staged Packages.");
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
