import type { VoiceLibrary } from "./library.js";
import { createClipPlayer } from "./playback.js";
import type { SavedVoices } from "./saved.js";
import { isAudio, isSavingData } from "./saved.js";

export interface RecordedLine {
  /** What `library.find` gave for the words. */
  clips: readonly string[];
  /** How late the line may start, in milliseconds. A call after the play is worse than none. */
  within: number;
}

export interface RecordedVoice {
  /** Fetches the files of a line that is likely to come. */
  prepare(line: Pick<RecordedLine, "clips">): Promise<void>;
  /** False if the audience never heard all of it. */
  speak(line: RecordedLine, signal: AbortSignal): Promise<boolean>;
  /** Fetches the list of recordings, for a booth that is turned on mid-game. */
  warm(): Promise<void>;
  setPaused(paused: boolean): void;
  /** From 0 to 1. Pass only 0 or 1 if the mixer sets the level, or it counts twice. */
  setVolume(volume: number): void;
  dispose(): void;
}

/** Lines heard before the rest is worth keeping on the device. */
const LINES_BEFORE_SAVING = 12;
/** Between two files saved in the background. */
const QUIET_MS = 400;
const KEEP = 80;

/** The work, unless it takes too long or the line is called off. */
const inTime = <T>(work: Promise<T>, ms: number, signal: AbortSignal): Promise<T | null> =>
  new Promise((resolve) => {
    const giveUp = () => settle(null);
    const timer = setTimeout(giveUp, ms);
    const settle = (value: T | null) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", giveUp);
      resolve(value);
    };
    if (signal.aborted) return giveUp();
    signal.addEventListener("abort", giveUp, { once: true });
    work.then(settle, giveUp);
  });

type Requests = Map<string, Promise<ArrayBuffer | null>>;
// Per-game wrappers share the library's ready function for the life of the page.
// A joke airs at most once a game, so remember the last completed take across games.
// Each original URL belongs to a single speaker and script line.
type Take = { url: string };
const pending = new WeakMap<VoiceLibrary["ready"], Requests>();
const rotations = new WeakMap<VoiceLibrary["ready"], Map<string, Take>>();

export const createRecordedVoice = (
  library: VoiceLibrary,
  saved: SavedVoices,
  output: () => AudioNode | null,
  /** Whether the rest of the recordings are saved on the device once a few have been heard. */
  { keep = true }: { keep?: boolean } = {},
): RecordedVoice => {
  const player = createClipPlayer();
  const files: Requests = new Map();
  const loading: Requests = pending.get(library.ready) ?? new Map();
  pending.set(library.ready, loading);
  const last = rotations.get(library.ready) ?? new Map<string, Take>();
  rotations.set(library.ready, last);
  /** Names heard in this game, to be there for the next one. */
  const names = new Set<string>();
  let heard = 0;
  let gone = false;
  let talking = false;
  let paused = false;
  let saving = false;
  let allSaved = false;
  let volume = 1;

  const request = (url: string): Promise<ArrayBuffer | null> => {
    let answered = false;
    return fetch(url, { signal: AbortSignal.timeout(15_000) })
      .then((response) => {
        // A server that is busy or in trouble may have it the next time.
        answered = response.ok || response.status === 404 || response.status === 410;
        if (!isAudio(response)) throw new Error(`No recording at ${url}`);
        return response.arrayBuffer().catch((error: unknown) => {
          answered = false;
          throw error;
        });
      })
      .catch(() => {
        // The line is skipped, and the writer picks others from here on.
        void library.lost(url, answered);
        return null;
      });
  };
  const load = (url: string): Promise<ArrayBuffer | null> => {
    const known = files.get(url);
    if (known) return known;
    const file = loading.get(url) ?? request(url).finally(() => loading.delete(url));
    loading.set(url, file);
    void file.then((bytes) => {
      if (!bytes) files.delete(url);
    });
    files.set(url, file);
    for (const old of files.keys()) {
      if (files.size <= KEEP) break;
      files.delete(old);
    }
    return file;
  };

  const silenced = () => gone || volume === 0;

  /** Waits for a moment when nobody is talking. Turning the announcers off ends the saving. */
  const quiet = async () => {
    do await new Promise((resolve) => setTimeout(resolve, QUIET_MS));
    while ((talking || paused) && !silenced() && saved.canDownload());
    return !silenced();
  };

  const keepTheRest = async () => {
    if (allSaved || saving || ++heard < LINES_BEFORE_SAVING || !saved.canDownload()) return;
    saving = true;
    try {
      if (!library.isComplete()) await library.ready();
      const known = library.all();
      const listText = library.listText();
      const starter = known.filter((url) => !library.isName(url));
      allSaved = await saved
        .fill(
          {
            starter,
            starterList: library.starterList,
            starterText: library.starterText(),
            list: library.list,
            listText,
            known,
            names,
          },
          quiet,
        )
        .catch(() => false);
    } finally {
      saving = false;
    }
  };

  const decode = async (url: string, node: AudioNode) => {
    const bytes = await load(url);
    if (!bytes) return null;
    try {
      // Decoding empties the buffer it is given. A call may be wanted again.
      return { bytes, audio: await node.context.decodeAudioData(bytes.slice(0)) };
    } catch {
      // A broken file: the writer picks others from here on. A sound system that was closed in the
      // meantime says nothing about the file.
      if (node.context.state !== "closed") {
        files.delete(url);
        void library.lost(url, true);
      }
      return null;
    }
  };

  /** Prepare every sentence before the first word goes on air. Always reserve time
   * for the original, which prepare() has already requested. */
  const parts = async (line: RecordedLine, node: AudioNode, signal: AbortSignal) => {
    const planned = new Map<string, Take>();
    const clips = await Promise.all(
      line.clips.map(async (original) => {
        const previous = planned.get(original) ?? last.get(original);
        const choices = library.alternates(original);
        const next = previous && choices[choices.indexOf(previous.url) + 1];
        const take = { url: next ?? original };
        planned.set(original, take);
        if (next) {
          const clip = await inTime(decode(next, node), Math.min(250, line.within / 2), signal);
          if (clip) return { original, previous, take, ...clip };
          if (signal.aborted || silenced()) return null;
          take.url = original;
        }
        const clip = await decode(original, node);
        return clip ? { original, previous, take, ...clip } : null;
      }),
    );
    return clips.length && clips.every((clip) => clip !== null) ? clips : null;
  };

  return {
    async prepare(line) {
      if (!silenced() && !isSavingData()) await Promise.all(line.clips.map(load));
    },
    async speak(line, signal) {
      const node = output();
      if (!node || silenced() || signal.aborted) return false;
      const clips = await inTime(parts(line, node, signal), line.within, signal);
      if (!clips) return false;
      talking = true;
      try {
        for (const { audio } of clips) {
          if (signal.aborted || silenced()) return false;
          await player.play(audio, node, signal);
          if (signal.aborted || silenced()) return false;
        }
      } finally {
        talking = false;
      }
      if (signal.aborted) return false;
      // Commit only a complete line. A slow booth cannot overwrite a newer play,
      // even if that play wrapped back to the same URL.
      for (const { original, previous, take, bytes } of clips) {
        if (last.get(original) === previous && library.alternates(original).length) {
          last.set(original, take);
        }
        const { url } = take;
        if (url !== original) void saved.keep(url, bytes).catch(() => undefined);
        if (url !== original || !library.isName(url) || names.has(url)) continue;
        names.add(url);
      }
      if (keep) void keepTheRest();
      return true;
    },
    setPaused(next) {
      paused = next;
      player.setPaused(next);
    },
    setVolume(next) {
      volume = next;
      player.setVolume(volume);
      if (volume === 0) player.stop();
    },
    warm: () => library.ready(),
    dispose() {
      gone = true;
      player.stop();
    },
  };
};
