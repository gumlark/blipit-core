import type { Speaker, VoiceManifest } from "./manifest.js";
import { isManifest, isStem, SPEAKERS } from "./manifest.js";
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
  const all = () => [...originals, ...extras];

  const offerSavedOnly = async () => {
    if (saved) return;
    const found = await savedOf(all());
    // The network may have come back while the device was looking.
    if (navigator.onLine) return;
    saved = found;
    savedOriginals = [...found].filter((url) => !extras.has(url)).length;
    addEventListener("online", () => (saved = null), { once: true });
  };

  const read = (value: VoiceManifest) => {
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

  const load = async () => {
    const value: unknown = await fetch(list, { signal: AbortSignal.timeout(listMs) })
      .then(async (response) => {
        text = await response.text();
        return JSON.parse(text);
      })
      // Not part of this build, or offline before it was ever fetched.
      .catch(() => null);
    if (isManifest(value)) read(value);
    // Ask again next time, in case it was only the network.
    else loading = null;
    if (manifest && !navigator.onLine) await offerSavedOnly();
  };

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
    listText: () => (manifest ? text : null),
    ready: () => (loading ??= load()),
    async lost(url, answered) {
      if (answered) missing.add(url);
      else if (!navigator.onLine) await offerSavedOnly();
    },
  };
};
