// Runs in Node, while a game is built or a pack is made. Nothing here reaches a player.
import { copyFile, mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isManifest, isStem, SPEAKERS, starterOf } from "./dist/manifest.js";
import { keyOf } from "./dist/words.js";

const AI_NOTE =
  "Walt Brannigan and Jim Calder are fictional. Their voices were made by AI, and no real person's voice is copied.";

const pathOf = (place) => (place instanceof URL ? fileURLToPath(place) : place);
const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const stemsOf = (list) => [
  ...new Set(
    SPEAKERS.flatMap((who) => [
      ...Object.values(list.clips[who]),
      ...Object.values(list.alternates?.[who] ?? {}).flat(),
    ]),
  ),
];
const checked = (list, where) => {
  if (!isManifest(list)) throw new Error(`${where} has no list of voices that this version reads`);
  const odd = [...stemsOf(list), ...(list.names ?? [])].find((stem) => !isStem(stem));
  if (odd !== undefined) throw new Error(`${where} lists an odd file name: ${odd}`);
  return list;
};
const readOrNull = (path) =>
  readFile(path).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });

export function mergeManifests(manifests) {
  const clips = { play_by_play: {}, color: {} };
  const alternates = { play_by_play: {}, color: {} };
  for (const list of manifests)
    for (const who of SPEAKERS) {
      for (const [key, stem] of Object.entries(list.clips[who])) {
        if (Object.hasOwn(clips[who], key) && clips[who][key] !== stem)
          throw new Error(`Two packs have a different first take of "${key}"`);
        clips[who][key] = stem;
      }
      for (const [key, stems] of Object.entries(list.alternates?.[who] ?? {}))
        alternates[who][key] = [...new Set([...(alternates[who][key] ?? []), ...stems])];
    }
  return {
    format: 1,
    styles: [...new Set(manifests.flatMap((list) => list.styles))],
    clips,
    alternates,
    names: [...new Set(manifests.flatMap((list) => list.names ?? []))],
  };
}

/** Lines that this list has and the other one lacks. */
const linesLost = (before, after) =>
  SPEAKERS.flatMap((who) =>
    Object.keys(before.clips[who]).filter((key) => !Object.hasOwn(after.clips[who], key)),
  );

export async function copyVoices({ packs, to, allowFewer = false }) {
  if (!packs.length) throw new Error("Name the packs to copy");
  const target = pathOf(to);
  const lists = [];
  const info = [];
  const sources = new Map();
  // Read everything first, so that a bad pack changes nothing.
  for (const place of packs) {
    const folder = pathOf(place);
    const { name, version } = await readJson(join(folder, "package.json"));
    const list = checked(await readJson(join(folder, "voices.json")), name);
    let bytes = 0;
    for (const stem of stemsOf(list)) {
      const path = join(folder, "audio", `${stem}.mp3`);
      const audio = await readOrNull(path);
      if (!audio?.length) throw new Error(`${name} has no recording ${stem}.mp3`);
      const before = sources.get(stem);
      if (before && !audio.equals(await readFile(before)))
        throw new Error(`Two packs have a different ${stem}.mp3`);
      sources.set(stem, path);
      bytes += audio.length;
    }
    lists.push(list);
    info.push({ name, version, files: stemsOf(list).length, bytes });
  }
  const merged = mergeManifests(lists);
  const present = await readOrNull(join(target, "manifest.json"));
  const lost = present ? linesLost(checked(JSON.parse(present), target), merged) : [];
  // A forgotten pack would silence its lines, and players' devices would delete them.
  if (lost.length && !allowFewer)
    throw new Error(`No pack has ${lost.length} lines that ${target} has, such as "${lost[0]}"`);
  const missing = [];
  for (const [stem, path] of sources) {
    const old = await readOrNull(join(target, `${stem}.mp3`));
    if (!old) missing.push([stem, path]);
    // Players keep a file under its address for good, so another recording needs another name.
    else if (!old.equals(await readFile(path)))
      throw new Error(`${stem}.mp3 is there with another recording`);
  }
  await mkdir(target, { recursive: true });
  for (const [stem, path] of missing) {
    // Under its own name only once it is whole, so that a stopped build can start again.
    const part = join(target, `${stem}.part`);
    await copyFile(path, part);
    await rename(part, join(target, `${stem}.mp3`));
  }
  await writeFile(join(target, "starter.json"), JSON.stringify(starterOf(merged)) + "\n");
  await writeFile(join(target, "manifest.json"), JSON.stringify(merged) + "\n");
  const unused = (await readdir(target)).filter(
    (file) => file.endsWith(".mp3") && !sources.has(file.slice(0, -4)),
  );
  return { packs: info, copied: missing.length, unused };
}

const isEmpty = (list) => stemsOf(list).length === 0;
const about = { lines: "lines", names: "lines with a player's name", extra: "more takes" };

/** Which pack each line belongs to. A batch of new recordings then changes one or two packs. */
function split(list, names) {
  const spoken = new Set(names.map(keyOf));
  const isNamed = (key) => key.split(" ").some((word) => spoken.has(word));
  const rare = new Set(list.names ?? []);
  const part = (keep, alternates) => {
    const clips = Object.fromEntries(
      SPEAKERS.map((who) => [
        who,
        Object.fromEntries(
          Object.entries(list.clips[who]).filter(([key, stem]) => keep(key, stem)),
        ),
      ]),
    );
    const some = { format: 1, styles: list.styles, clips, ...(alternates && { alternates }) };
    return { ...some, names: stemsOf(some).filter((stem) => rare.has(stem)) };
  };
  // "Baker" can also be a street. Only occasional lines are looked at, so the starter stays whole.
  const named = (key, stem) => rare.has(stem) && isNamed(key);
  return {
    lines: part((key, stem) => !named(key, stem)),
    names: part(named),
    extra: part(() => false, list.alternates ?? {}),
  };
}

export async function makePacks({
  from,
  to,
  game,
  version,
  names,
  license,
  releaseBaseball = false,
}) {
  if (releaseBaseball && (game !== "baseball" || license !== "GPL-3.0-only"))
    throw new Error("Only the approved GPL baseball packs can be released");
  if (!license) throw new Error("Give the license of the recordings, or UNLICENSED");
  const [source, target] = [pathOf(from), pathOf(to)];
  const list = checked(await readJson(join(source, "manifest.json")), source);
  const listed = new Set(stemsOf(list));
  const orphan = (await readdir(source)).find(
    (file) => file.endsWith(".mp3") && !listed.has(file.slice(0, -4)),
  );
  if (orphan) throw new Error(`${orphan} is in no line of the list`);
  await mkdir(target, { recursive: true });
  if ((await readdir(target)).length) throw new Error(`${target} is not empty`);
  const info = [];
  for (const [part, voices] of Object.entries(split(list, names))) {
    if (isEmpty(voices)) continue;
    const id = `blipit-voices-${game}${part === "lines" ? "" : "-" + part}`;
    const folder = join(target, id);
    await mkdir(join(folder, "audio"), { recursive: true });
    let bytes = 0;
    for (const stem of stemsOf(voices)) {
      const audio = await readOrNull(join(source, `${stem}.mp3`));
      if (!audio?.length) throw new Error(`${source} has no recording ${stem}.mp3`);
      await copyFile(join(source, `${stem}.mp3`), join(folder, "audio", `${stem}.mp3`));
      bytes += audio.length;
    }
    const description = `Recorded announcers for BlipIt ${game}: ${about[part]}. Voices made by AI`;
    const pkg = {
      name: `@gumlark/${id}`,
      version,
      description,
      type: "module",
      author: "Gumlark <hello@gumlark.com>",
      license,
      // Recording terms and permission to publish are separate decisions.
      ...(!releaseBaseball && { private: true }),
      repository: { type: "git", url: "git+https://github.com/gumlark/blipit-core.git" },
      exports: { ".": "./index.js", "./voices.json": "./voices.json" },
      files: ["index.js", "voices.json", "audio"],
      sideEffects: false,
    };
    if (license === "GPL-3.0-only") {
      await copyFile(new URL("./LICENSE", import.meta.url), join(folder, "LICENSE"));
    }
    const readme = `# ${pkg.name}\n\n${description}.\n\n${AI_NOTE} Tell your listeners so too.\n\nPerformed with [VibeVoice-1.5B](https://huggingface.co/microsoft/VibeVoice-1.5B) (MIT, Microsoft) in voices invented from written descriptions with [Qwen3-TTS](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) (Walt, Apache-2.0) and [Maya1](https://huggingface.co/maya-research/maya1) with [SNAC](https://huggingface.co/hubertsiuzdak/snac_24khz) (Jim, Apache-2.0 and MIT).\n\nLicense of the recordings: ${license}. Copy them into a game with [@gumlark/blipit-voices](https://github.com/gumlark/blipit-core/tree/main/packages/voices).\n`;
    const files = {
      "package.json": JSON.stringify(pkg, null, 2) + "\n",
      "voices.json": JSON.stringify({ ...voices, note: AI_NOTE }) + "\n",
      "index.js":
        '/** The folder of this pack, for copyVoices. */\nexport default new URL(".", import.meta.url);\n',
      "README.md": readme,
    };
    for (const [file, text] of Object.entries(files)) await writeFile(join(folder, file), text);
    info.push({ name: pkg.name, version, files: stemsOf(voices).length, bytes });
  }
  return info;
}
