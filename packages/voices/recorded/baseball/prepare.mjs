// Run from a built Core checkout. Read only the packages installed in Legends.
import assert from "node:assert/strict";
import { mkdir, readFile, realpath } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { copyVoices } from "@gumlark/blipit-voices/build";

const core = fileURLToPath(new URL("../../../../", import.meta.url));
const game = await realpath(process.env.BLIPIT_LEGENDS || resolve(core, "../blipit-legends"));
const to = resolve(process.env.BLIPIT_BOOTH || join(core, ".recordings/baseball"));
const outsideGame = relative(game, to);
assert(
  isAbsolute(outsideGame) || outsideGame === ".." || outsideGame.startsWith(".." + sep),
  "Use a separate BLIPIT_BOOTH outside the game checkout",
);
const read = async (dir) => JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
const pins = (await read(game)).devDependencies;
const packs = [];
for (const suffix of ["", "-names", "-extra"]) {
  const name = "@gumlark/blipit-voices-baseball" + suffix;
  const folder = join(game, "node_modules", name);
  const pkg = await read(folder);
  assert.equal(pkg.name, name);
  assert.equal(pkg.version, pins[name], "Install the pinned version of " + name);
  assert.equal(pkg.license, "GPL-3.0-only");
  packs.push(folder);
}
await mkdir(dirname(to), { recursive: true });
await mkdir(to);
const result = await copyVoices({ packs, to });
console.log(result.packs, result.copied, "recordings in", to);
