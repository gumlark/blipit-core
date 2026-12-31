// Makes the voice packs of a game from a folder of recordings. Sends nothing anywhere.
//   npm run build && node scripts/voice-packs.mjs baseball 1.0.0 <recordings> <empty folder> --legends-gpl
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { makePacks } from "@gumlark/blipit-voices/build";
import { HOCKEY_LAST_NAMES, LAST_NAMES, MORE_LAST_NAMES } from "@gumlark/blipit-voices/names";

const [game, version, from, to, terms, mode, ...extra] = process.argv.slice(2);
assert.ok(
  terms === undefined || (game === "baseball" && terms === "--legends-gpl"),
  "Use --legends-gpl only for the approved Baseball Legends recordings",
);
assert.ok(
  !extra.length &&
    (mode === undefined || (mode === "--release-baseball" && terms === "--legends-gpl")),
  "Unexpected pack options",
);
assert.ok(["baseball", "hockey"].includes(game), "Give the game, baseball or hockey");
assert.match(version ?? "", /^\d+\.\d+\.\d+$/, "Give the version, such as 1.0.0");
assert.ok(from && to, "Give the folder of recordings and an empty folder for the packs");
const MB = 1024 * 1024;
const packs = await makePacks({
  from,
  to,
  game,
  version,
  names: [...LAST_NAMES, ...MORE_LAST_NAMES, ...HOCKEY_LAST_NAMES],
  // Only the existing Walt and Jim recordings in Baseball Legends have approved terms.
  releaseBaseball: mode === "--release-baseball",
  license: terms === "--legends-gpl" ? "GPL-3.0-only" : "UNLICENSED",
});
for (const { name, files } of packs) {
  const folder = join(resolve(to), name.replace("@gumlark/", ""));
  const [{ size }] = JSON.parse(
    execFileSync("npm", ["pack", "--dry-run", "--json"], {
      cwd: folder,
      encoding: "utf8",
      maxBuffer: 2 ** 26,
      stdio: ["ignore", "pipe", "ignore"],
      shell: process.platform === "win32",
    }),
  );
  console.log(`${name} ${version}: ${files} recordings, ${(size / MB).toFixed(1)} MB`);
  assert.ok(size < 50 * MB, "Keep a pack under 50 MB");
}
