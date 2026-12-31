import { test } from "node:test";
import { execFileSync } from "node:child_process";
import { archiveName, baseballNames, checkArchive } from "../../../scripts/archives.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { copyVoices, makePacks, mergeManifests } from "@gumlark/blipit-voices/build";
import {
  FIRST_NAMES,
  HOCKEY_LAST_NAMES,
  LAST_NAMES,
  MORE_LAST_NAMES,
} from "@gumlark/blipit-voices/names";

const list = {
  styles: ["television", "radio"],
  clips: {
    play_by_play: { "home run adams": "a1", "what a day": "a2", "home run": "a3" },
    color: { "the adams family": "a4" },
  },
  alternates: { play_by_play: { "home run": ["b1", "b2"] }, color: {} },
  names: ["a1", "a2"],
};
async function inFolder(work) {
  const folder = await mkdtemp(join(tmpdir(), "blipit-voices-"));
  try {
    const from = join(folder, "from");
    await mkdir(from);
    await writeFile(join(from, "manifest.json"), JSON.stringify(list));
    for (const stem of ["a1", "a2", "a3", "a4", "b1", "b2"])
      await writeFile(join(from, stem + ".mp3"), "sound of " + stem);
    const options = { game: "baseball", version: "1.0.0", names: ["Adams"], license: "UNLICENSED" };
    await work({ folder, from, options: { ...options, from, to: join(folder, "packs") } });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
const places = (to) => ["", "-names", "-extra"].map((s) => join(to, "blipit-voices-baseball" + s));

test("packs put back together are the same folder of recordings", () =>
  inFolder(async ({ folder, from, options }) => {
    const packs = await makePacks(options);
    // Only an occasional line with a name is a name. The starter stays in one pack.
    assert.deepEqual(
      packs.map(({ name, files }) => [name, files]),
      [
        ["@gumlark/blipit-voices-baseball", 3],
        ["@gumlark/blipit-voices-baseball-names", 1],
        ["@gumlark/blipit-voices-baseball-extra", 2],
      ],
    );
    const to = join(folder, "game");
    await mkdir(to);
    await writeFile(join(to, "zz.mp3"), "old");
    const first = await copyVoices({ packs: places(options.to), to });
    assert.equal(first.copied, 6);
    assert.deepEqual(JSON.parse(await readFile(join(to, "starter.json"), "utf8")), {
      styles: list.styles,
      clips: { play_by_play: { "home run": "a3" }, color: list.clips.color },
    });
    assert.deepEqual(first.unused, ["zz.mp3"]);
    const merged = JSON.parse(await readFile(join(to, "manifest.json"), "utf8"));
    assert.deepEqual({ ...merged, names: merged.names.sort() }, { format: 1, ...list });
    for (const file of (await readdir(from)).filter((name) => name.endsWith(".mp3")))
      assert.deepEqual(await readFile(join(to, file)), await readFile(join(from, file)));
    assert.equal((await copyVoices({ packs: places(options.to), to })).copied, 0);
  }));
test("npm refuses packs without a license, and each says that AI made the voices", () =>
  inFolder(async ({ options }) => {
    await makePacks(options);
    for (const place of places(options.to)) {
      assert.equal(JSON.parse(await readFile(join(place, "package.json"), "utf8")).private, true);
      assert.match(await readFile(join(place, "README.md"), "utf8"), /made by AI/);
    }
    await assert.rejects(makePacks(options), /is not empty/);
  }));
test("choosing recording terms does not make any pack publishable", () =>
  inFolder(async ({ options }) => {
    await makePacks({ ...options, license: "GPL-3.0-only" });
    for (const place of places(options.to)) {
      const pkg = JSON.parse(await readFile(join(place, "package.json"), "utf8"));
      assert.equal(pkg.private, true);
      assert.equal(pkg.license, "GPL-3.0-only");
      assert.deepEqual(
        await readFile(join(place, "LICENSE")),
        await readFile(new URL("../packages/voices/LICENSE", import.meta.url)),
      );
      assert.match(
        await readFile(join(place, "README.md"), "utf8"),
        /License of the recordings: GPL-3.0-only/,
      );
    }
  }));
test("only an explicit GPL baseball release prepares public pack manifests", () =>
  inFolder(async ({ options }) => {
    const release = { ...options, releaseBaseball: true };
    await assert.rejects(makePacks(release), /approved GPL baseball/);
    await assert.rejects(
      makePacks({ ...release, game: "hockey", license: "GPL-3.0-only" }),
      /approved GPL baseball/,
    );
    await makePacks({ ...release, license: "GPL-3.0-only" });
    for (const place of places(options.to)) {
      const pkg = JSON.parse(await readFile(join(place, "package.json"), "utf8"));
      assert.equal(pkg.private, undefined);
      assert.equal(pkg.license, "GPL-3.0-only");
      assert.equal(pkg.scripts, undefined);
      const name = pkg.name.slice("@gumlark/blipit-".length);
      assert.ok(baseballNames.includes(name));
      const file = archiveName(name, pkg.version);
      const cwd = join(place, "test-archive");
      await mkdir(cwd);
      await cp(place + "/audio", join(cwd, "package/audio"), { recursive: true });
      for (const f of ["package.json", "index.js", "voices.json", "README.md", "LICENSE"])
        await cp(join(place, f), join(cwd, "package", f));
      const paths = [
        "package.json",
        "index.js",
        "voices.json",
        "README.md",
        "LICENSE",
        ...(await readdir(join(place, "audio"))).map((f) => "audio/" + f),
      ];
      const pack = () =>
        execFileSync("tar", ["-czf", file, ...paths.map((f) => "package/" + f)], { cwd });
      pack();
      checkArchive(cwd, name, pkg.version);
      await writeFile(join(cwd, "package/index.js"), "unexpected code");
      pack();
      assert.throws(() => checkArchive(cwd, name, pkg.version));
    }
  }));
test("a pack with a missing or a changed file stops the build before anything is copied", () =>
  inFolder(async ({ folder, options }) => {
    await makePacks(options);
    const to = join(folder, "game");
    const packs = places(options.to);
    await rm(join(packs[2], "audio", "b2.mp3"));
    await assert.rejects(copyVoices({ packs, to }), /no recording b2\.mp3/);
    await assert.rejects(readdir(to), /ENOENT/);
    await mkdir(to);
    await writeFile(join(to, "a3.mp3"), "another take");
    await assert.rejects(
      copyVoices({ packs: packs.slice(0, 2), to }),
      /a3\.mp3 is there with another recording/,
    );
    assert.deepEqual(await readdir(to), ["a3.mp3"]);
  }));
test("a forgotten pack can't silence its lines unnoticed", () =>
  inFolder(async ({ folder, options }) => {
    await makePacks(options);
    const to = join(folder, "game");
    const packs = places(options.to);
    await copyVoices({ packs, to });
    await assert.rejects(copyVoices({ packs: [], to }), /Name the packs/);
    await assert.rejects(copyVoices({ packs: [packs[0]], to }), /1 lines .* "home run adams"/);
    const { unused } = await copyVoices({ packs: [packs[0]], to, allowFewer: true });
    assert.deepEqual(unused.sort(), ["a1.mp3", "b1.mp3", "b2.mp3"]);
  }));
test("packs need a word on their license, and every recording a line", () =>
  inFolder(async ({ from, options }) => {
    await assert.rejects(makePacks({ ...options, license: undefined }), /Give the license/);
    await writeFile(join(from, "zz.mp3"), "sound");
    await assert.rejects(makePacks(options), /zz\.mp3 is in no line/);
  }));
test("a file name can't leave the folder", () =>
  inFolder(async ({ from, options }) => {
    const odd = { ...list, alternates: { color: { "the adams family": ["../secret"] } } };
    await writeFile(join(from, "manifest.json"), JSON.stringify(odd));
    await assert.rejects(makePacks(options), /odd file name/);
  }));
test("two packs may share a line only with the same first take", () => {
  assert.doesNotThrow(() => mergeManifests([list, list]));
  const other = { ...list, clips: { ...list.clips, color: { "the adams family": "c1" } } };
  assert.throws(() => mergeManifests([list, other]), /different first take/);
});
test("shipped lists of names never change, or existing leagues would", () => {
  const print = (names) => createHash("sha256").update(names.join()).digest("hex").slice(0, 12);
  assert.deepEqual([FIRST_NAMES, LAST_NAMES, MORE_LAST_NAMES].map(print), [
    "677431b68bcf",
    "923f4d5e64a1",
    "79f2428e9440",
  ]);
  const last = [...LAST_NAMES, ...MORE_LAST_NAMES, ...HOCKEY_LAST_NAMES];
  assert.equal(new Set(last).size, last.length);
});
