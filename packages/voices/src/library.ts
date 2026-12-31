import type { Speaker, VoiceManifest } from "./manifest.js";
import { isManifest, isStem, SPEAKERS, starterOf } from "./manifest.js";
import { keyOf, sentencesOf } from "./words.js";

export interface VoiceLibrary {
  /** True while this broadcast style, or any if none is named, is spoken from recordings. */
  covers(style?: string): boolean;
  /** Addresses of the files that make up the line, or null if any of it was never recorded. */
  find(speaker: Speaker, text: string): string[] | null;
  /** Every file there is. */
  all(): string[];
  /** Other takes of this file, in the order they take turns. */
  alternates(original: string): readonly string[];
  /** Whether this file is one of those a game needs only a few of, like the players' names. */
  isName(url: string): boolean;
  /** The address of the list. */
  readonly list: string;
  readonly starterList: string;
  isComplete(): boolean;
  starterText(): string;
  /** The list as it was fetched, or null before. */
  listText(): string | null;
  /** Fetches the list the first time. Resolves once known whether there are recordings. */
  ready(): Promise<void>;
  /**
   * A file could not be had. If the site `answered` that it is not there, its line is not offered
   * again. Offline, only what is on the device is offered until the network is back.
   */
  lost(url: string, answered: boolean): Promise<void>;
}

export interface LibraryOptions {
  /** Which of these files are on the device, see `createSavedVoices`. */
  saved(urls: readonly string[]): Promise<ReadonlySet<string>>;
  /** With fewer original files than this on the device, a game had better start with another voice. */
  enoughSaved?: number;
  /** A list that takes longer than this is no use to a game already under way. */
  listMs?: number;
}

/** @param baseUrl The folder on the game's own site that holds the files, with a slash at its end. */
export const createVoiceLibrary = (
  baseUrl: string,
  { saved: savedOf, enoughSaved = 120, listMs = 6000 }: LibraryOptions,
): VoiceLibrary => {
  let manifest: VoiceManifest | null = null;
  let text: string | null = null;
  let loading: Promise<void> | null = null;
  /** Null while the network answers. */
  let saved: ReadonlySet<string> | null = null;
  let savedOriginals = 0;
  const missing = new Set<string>();
  const names = new Set<string>();
  const takes = new Map<string, string[]>();
  const originals = new Set<string>();
  const extras = new Set<string>();
  const address = (stem: string) => `${baseUrl}${stem}.mp3`;
  const list = `${baseUrl}manifest.json`;
  const starterList = baseUrl + "starter.json";
  const all = () => [...originals, ...extras];

  const offerSavedOnly = async () => {
    const current = manifest;
    const found = await savedOf(all()).catch(() => new Set<string>());
    // The network may have come back while the device was looking.
    if (navigator.onLine || current !== manifest) return;
    saved = found;
    savedOriginals = [...found].filter((url) => !extras.has(url)).length;
    addEventListener("online", backOnline, { once: true });
  };
  const backOnline = () => {
    saved = null;
    if (!text) void ready();
  };

  const read = (value: VoiceManifest) => {
    names.clear();
    takes.clear();
    originals.clear();
    extras.clear();
    manifest = value;
    for (const stem of value.names ?? []) names.add(address(stem));
    for (const who of SPEAKERS)
      for (const stem of Object.values(value.clips[who])) originals.add(address(stem));
    for (const who of SPEAKERS)
      for (const [key, stems] of Object.entries(value.alternates?.[who] ?? {})) {
        const original = value.clips[who][key];
        if (typeof original !== "string" || !Array.isArray(stems)) continue;
        const urls = [...new Set(stems.filter(isStem).map(address))].filter(
          (url) => !originals.has(url) && !extras.has(url),
        );
        for (const url of urls) extras.add(url);
        if (urls.length) takes.set(address(original), urls);
      }
  };

  const fetchList = async (url: string, signal: AbortSignal) => {
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) return null;
      const raw = await response.text();
      const value: unknown = JSON.parse(raw);
      return isManifest(value) ? { raw, value } : null;
    } catch {
      return null;
    }
  };

  const load = async () => {
    const small = manifest ? null : fetchList(starterList, AbortSignal.timeout(listMs));
    const stop = new AbortController();
    const deadline = setTimeout(() => stop.abort(), 30_000);
    const whole = fetchList(list, stop.signal).then(async (result) => {
      clearTimeout(deadline);
      if (!result) return false;
      text = result.raw;
      read(result.value);
      if (!navigator.onLine) await offerSavedOnly();
      return true;
    });
    // Give the names three seconds, then let the game start while the full list continues.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const patience = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, Math.min(3000, listMs));
    });
    await Promise.race([whole, patience]);
    clearTimeout(timer);
    if (!text && small) {
      const first = await Promise.race([small, whole.then((ok) => (ok ? null : small))]);
      if (!text && first) {
        read(first.value);
        if (!navigator.onLine) await offerSavedOnly();
      } else if (!text) {
        const grace = setTimeout(() => stop.abort(), Math.max(0, listMs - 3000));
        await whole;
        clearTimeout(grace);
      }
    }
    void whole.then((ok) => {
      if (!ok) loading = null;
    });
  };
  const ready = () => (loading ??= load());

  const offered = (url: string) => !missing.has(url) && (!saved || saved.has(url));

  return {
    covers: (style) =>
      !!manifest &&
      (!saved || savedOriginals >= enoughSaved) &&
      (style ? manifest.styles.includes(style) : manifest.styles.length > 0),
    find(speaker, text) {
      const known = manifest?.clips[speaker];
      if (!known) return null;
      const clip = (words: string): string | null => {
        const key = keyOf(words);
        const url = Object.hasOwn(known, key) ? address(known[key]) : null;
        return url && offered(url) ? url : null;
      };
      // A line performed whole sounds better than the same words put together.
      const whole = clip(text);
      const clips = whole ? [whole] : sentencesOf(text).map(clip);
      return clips.length && clips.every((url) => url !== null) ? clips : null;
    },
    all,
    alternates: (original) => takes.get(original)?.filter(offered) ?? [],
    isName: (url) => names.has(url) || extras.has(url),
    list,
    starterList,
    starterText: () => (manifest ? JSON.stringify(starterOf(manifest)) : ""),
    isComplete: () => text !== null,
    listText: () => text,
    ready,
    async lost(url, answered) {
      if (answered) missing.add(url);
      else if (!saved && !navigator.onLine) await offerSavedOnly();
    },
  };
};
