import { names } from "./archives.mjs";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { ReleaseClient } from "nx/release";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const check = (version) =>
  execFileSync(process.execPath, ["scripts/release.mjs"], {
    env: { ...process.env, VERSION: version },
  });
const bump = process.argv[2];
assert(["patch", "minor", "major"].includes(bump), "Choose patch, minor or major");
const current = read("packages/core/package.json").version;
check(current);
const lock = read("package-lock.json");
const projects = names.map((name) => {
  const path = "packages/" + name;
  const pkg = read(path + "/package.json");
  const entry = lock.packages[path];
  assert.equal(entry?.name, pkg.name, "Missing lock entry for " + path);
  assert.equal(entry.version, current, "Stale lockfile for " + path);
  return { path, pkg, entry };
});
const from = "v" + current;
execFileSync("git", ["merge-base", "--is-ancestor", "refs/tags/" + from, "HEAD"]);

// Use only the version and changelog APIs. GitHub owns tags and npm staging.
const release = new ReleaseClient(
  {
    projects: projects.map(({ pkg }) => pkg.name),
    projectsRelationship: "fixed",
    releaseTag: { pattern: "v{version}" },
    version: {
      currentVersionResolver: "disk",
      adjustSemverBumpsForZeroMajorVersion: false,
      versionActionsOptions: { skipLockFileUpdate: true },
    },
    conventionalCommits: {
      types: {
        // Core squash titles usually have no conventional prefix.
        __INVALID__: { semverBump: "none", changelog: { title: "Changes", hidden: false } },
      },
    },
    changelog: {
      workspaceChangelog: {
        createRelease: false,
        renderOptions: { authors: false, applyUsernameToAuthors: false },
      },
      projectChangelogs: false,
    },
  },
  true,
);
const git = { stageChanges: false, gitCommit: false, gitTag: false, gitPush: false };
const {
  workspaceVersion: version,
  projectsVersionData,
  releaseGraph,
} = await release.releaseVersion({ specifier: bump, ...git });
assert(version && version !== current, "Expected one new shared version");
check(version);
// Avoid a package-manager resolution pass or changes to private lock entries.
for (const { path, pkg, entry } of projects) {
  assert.deepEqual(read(path + "/package.json"), { ...pkg, version });
  entry.version = version;
}
writeFileSync("package-lock.json", JSON.stringify(lock, null, 2) + "\n");
await release.releaseChangelog({
  releaseGraph,
  version,
  versionData: projectsVersionData,
  from,
  to: "HEAD",
  interactive: "never",
  createRelease: false,
  ...git,
});
