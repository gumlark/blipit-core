import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Speaker, VoiceLibrary, VoiceManifest } from "@gumlark/blipit-voices";
import {
  createRecordedVoice as recordedVoice,
  createSavedVoices,
  createVoiceLibrary,
  isManifest,
  keyOf,
} from "@gumlark/blipit-voices";

const HERE = "/broadcast/booth/";
const CACHE = "test-voices";
const CALL_MS = 900;
const absolute = (url: string) => new URL(url, location.href).href;

const CALLS = [
  "Oh and one.",
  "One and two.",
  "Just misses.",
  "Foul ball.",
  "Swing and a miss, strike three!",
  "Called strike.",
  "Base hit!",
  "One out.",
  "Two down.",
];
const talk: { speaker: Speaker; text: string }[] = Array.from({ length: 150 }, (_, i) => ({
  speaker: i % 2 ? "color" : "play_by_play",
  text: `Story ${i}. Did it end well?`,
}));

let alternates: VoiceManifest["alternates"];
const manifest = (): VoiceManifest => {
  const clips: VoiceManifest["clips"] = { play_by_play: {}, color: {} };
  CALLS.forEach((text, i) => (clips.play_by_play[keyOf(text)] = `w${i}`));
  talk.forEach(({ speaker, text }, i) => (clips[speaker][keyOf(text)] = `b${i}`));
  clips.play_by_play["here's nash"] = "nash";
  clips.play_by_play["here's ortiz"] = "ortiz";
  if (alternates) clips.color["foul ball"] = "jim";
  return { styles: ["television"], clips, names: ["nash", "ortiz"], alternates };
};

/** Just enough of Cache Storage. */
let saved: Map<string, Response>;
let fetched: string[];
let online: boolean;
let controlled: boolean;
let writes: string[];
let missing: Set<string>;
/** Files that never arrive. */
let stuck: Set<string>;

beforeEach(() => {
  alternates = undefined;
  saved = new Map();
  fetched = [];
  online = true;
  controlled = false;
  writes = [];
  missing = new Set();
  stuck = new Set();
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  vi.stubGlobal("caches", {
    open: async (name: string) => {
      expect(name).toBe(CACHE);
      return {
        match: async (url: string) => saved.get(url),
        put: async (url: string, response: Response) => {
          writes.push(url);
          saved.set(url, response);
        },
        keys: async () => [...saved.keys()].map((url) => ({ url })),
        delete: async ({ url }: { url: string }) => saved.delete(url),
      };
    },
  });
  vi.stubGlobal("fetch", async (url: string) => {
    fetched.push(url);
    if (stuck.has(url)) return new Promise(() => undefined);
    // The list is kept by the service worker, along with whatever clips were saved.
    if (url.endsWith("manifest.json")) return new Response(JSON.stringify(manifest()));
    if (!online && !saved.has(absolute(url))) throw new TypeError("offline");
    // Unknown addresses answer with the app's own page.
    if (missing.has(url))
      return new Response("<html>", { headers: { "content-type": "text/html" } });
    // Mirror CacheFirst on a visit controlled by the worker.
    const cached = saved.get(absolute(url));
    if (controlled && cached) return cached.clone();
    const audio = new Response(url, { headers: { "content-type": "audio/mpeg" } });
    if (controlled) saved.set(absolute(url), audio.clone());
    return audio;
  });
  return () => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  };
});
afterEach(() => vi.useRealTimers());

const saves = createSavedVoices({ cacheName: CACHE });
const open = async (): Promise<VoiceLibrary> => {
  const library = createVoiceLibrary(HERE, { saved: saves.has });
  await library.ready();
  return library;
};
/** Each game may wrap the library, as long as it passes on `ready`. */
const forOneGame = (library: VoiceLibrary): VoiceLibrary => ({ ...library });
const createRecordedVoice = (
  library: VoiceLibrary,
  output: () => AudioNode | null,
  options?: { keep?: boolean },
) => recordedVoice(library, saves, output, options);
const said = (text: string, clips: string[] | null) => ({
  text,
  clips: clips ?? [],
  within: CALL_MS,
});
/** Can Walt say this? */
const says = (library: VoiceLibrary, text: string) => library.find("play_by_play", text) !== null;
const never = () => new AbortController().signal;

/** A mixer channel that plays every clip in an instant. */
const speaker = () => {
  const played = vi.fn();
  const param = { value: 1, setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() };
  const context = {
    state: "running",
    currentTime: 0,
    decodeAudioData: async (bytes: ArrayBuffer) => ({
      duration: 1,
      url: new TextDecoder().decode(bytes),
    }),
    createGain: () => ({ gain: param, connect: vi.fn(), disconnect: vi.fn() }),
    createBufferSource: () => {
      const source = {
        buffer: null as { url: string } | null,
        onended: null as (() => void) | null,
        connect: vi.fn(),
        stop: vi.fn(),
        start: () => {
          played(source.buffer?.url);
          queueMicrotask(() => source.onended?.());
        },
      };
      return source;
    },
  };
  return { played, output: () => ({ context }) as unknown as AudioNode };
};

describe("the list of recordings", () => {
  it("finds a line whole, or puts it together sentence by sentence", async () => {
    const library = await open();
    expect(library.covers("television")).toBe(true);
    expect(library.covers("radio")).toBe(false);
    expect(library.find("play_by_play", "Just misses. One and two.")).toEqual([
      `${HERE}w2.mp3`,
      `${HERE}w1.mp3`,
    ]);
    const whole = talk.find(({ text }) => text.endsWith("?"));
    expect(whole && library.find(whole.speaker, whole.text)).toHaveLength(1);
  });

  it("has nothing for a line with one sentence that was never recorded", async () => {
    const library = await open();
    expect(library.find("play_by_play", "Just misses. Yogi Vega steps in.")).toBeNull();
    expect(library.find("color", "Just misses.")).toBeNull();
  });
});

const mp3 = (stem: string) => HERE + stem + ".mp3";
const foul = (library: VoiceLibrary, who: Speaker = "play_by_play") => ({
  ...said("Foul ball.", library.find(who, "Foul ball.")),
});

describe("alternate takes", () => {
  beforeEach(() => {
    alternates = {
      play_by_play: { "foul ball": ["walt2", "walt3"], "one out": ["unused"] },
      color: { "foul ball": ["jim2"] },
    };
  });

  it("rotates separately for each announcer only after playback, keeping the writer and captions intact", async () => {
    const library = await open();
    const { played, output } = speaker();
    const voice = createRecordedVoice(library, output, { keep: false });
    const line = foul(library);
    expect(fetched).toEqual([library.starterList, library.list]);
    for (let i = 0; i < 4; i++) {
      expect(foul(library)).toEqual(line);
      await voice.prepare(line);
      await voice.prepare(line);
      expect(await voice.speak(line, never())).toBe(true);
      expect(await voice.speak(foul(library, "color"), never())).toBe(true);
    }
    expect(played.mock.calls.flat()).toEqual(
      ["w3", "jim", "walt2", "jim2", "walt3", "jim", "w3", "jim2"].map(mp3),
    );
    expect(line).toMatchObject({ text: "Foul ball.", clips: [mp3("w3")] });
    voice.dispose();
  });

  it("varies a once-per-game Jim reply across games but starts a fresh session on the original", async () => {
    const text = "Story 1. Did it end well?";
    alternates = { color: { [keyOf(text)]: ["reply2", "reply3"] } };
    const library = await open();
    const { played, output } = speaker();
    const original = library.find("color", text) ?? [];
    expect(original).toHaveLength(1);
    for (const pack of [library, library, await open(), library, library]) {
      const game = forOneGame(pack);
      const voice = createRecordedVoice(game, output, { keep: false });
      const reply = { ...said(text, game.find("color", text)), speaker: "color" as const };
      const before = fetched.length;
      await voice.prepare(reply);
      expect(fetched.slice(before)).toEqual(original);
      expect(await voice.speak(reply, never())).toBe(true);
      expect(reply).toMatchObject({ text, clips: original });
      voice.dispose();
    }
    expect(played.mock.calls.flat()).toEqual([
      ...original,
      mp3("reply2"),
      ...original,
      mp3("reply3"),
      ...original,
    ]);
  });

  it("ignores a late finish from an older booth and a cancelled multi-clip line", async () => {
    const library = await open();
    const { played, output } = speaker();
    const booth = () => createRecordedVoice(forOneGame(library), output, { keep: false });
    const first = booth();
    const line = foul(library);
    first.setPaused(true);
    const late = first.speak(line, never());
    const current = booth();
    expect(await current.speak(line, never())).toBe(true);
    expect(await current.speak(line, never())).toBe(true);
    first.setPaused(false);
    expect(await late).toBe(true);
    first.dispose();
    current.dispose();

    const cancelled = booth();
    const stop = new AbortController();
    played.mockImplementation((url: string) => {
      if (url === mp3("w7")) stop.abort();
    });
    const words = "Foul ball. One out.";
    expect(
      await cancelled.speak(said(words, library.find("play_by_play", words)), stop.signal),
    ).toBe(false);
    cancelled.dispose();
    const next = booth();
    expect(await next.speak(line, never())).toBe(true);
    expect(played.mock.calls.flat()).toEqual(
      ["w3", "walt2", "w3", "walt3", "w7", "walt3"].map(mp3),
    );
    next.dispose();
  });

  it("plays the cached Jim original across games when offline without his alternate", async () => {
    saved.set(absolute(mp3("jim")), new Response());
    online = false;
    const library = await open();
    const { played, output } = speaker();
    for (let i = 0; i < 2; i++) {
      const voice = createRecordedVoice(forOneGame(library), output, { keep: false });
      expect(await voice.speak(foul(library, "color"), never())).toBe(true);
      voice.dispose();
    }
    expect(played.mock.calls.flat()).toEqual([mp3("jim"), mp3("jim")]);
    expect(fetched).not.toContain(mp3("jim2"));
  });

  it("keeps startup independent, prioritizes the starter and active roster, then completes every take", async () => {
    vi.useFakeTimers();
    const library = await open();
    const voice = createRecordedVoice(library, speaker().output);
    const ortiz = said("Here's Ortiz.", library.find("play_by_play", "Here's Ortiz."));
    await voice.speak(ortiz, never());
    for (let i = 0; i < 11; i++) await voice.speak(foul(library), never());
    expect(new Set(fetched)).toEqual(
      new Set([library.starterList, library.list, ...["ortiz", "w3", "walt2", "walt3"].map(mp3)]),
    );
    const starter = library.all().filter((url) => !library.isName(url));
    await vi.advanceTimersByTimeAsync(400 * (starter.length + 2));
    expect(saved.has(absolute(library.list))).toBe(true);
    expect(saved.has(absolute(mp3("walt2")))).toBe(true);
    expect(saved.has(absolute(mp3("walt3")))).toBe(true);
    expect(starter.every((url) => saved.has(absolute(url)))).toBe(true);
    expect(fetched).not.toContain(mp3("unused"));
    expect(fetched).not.toContain(mp3("jim2"));
    await vi.advanceTimersByTimeAsync(400);
    expect(saved.has(absolute(mp3("ortiz")))).toBe(true);
    expect(saved.has(absolute(mp3("nash")))).toBe(false);
    await vi.advanceTimersByTimeAsync(120_000);
    expect([...saved.keys()].sort()).toEqual(
      [...library.all(), library.starterList, library.list].map(absolute).sort(),
    );
    voice.dispose();
  });

  it("shares a single quiet download across overlapping booths and pauses between files", async () => {
    vi.useFakeTimers();
    const library = await open();
    const booths = [
      createRecordedVoice(forOneGame(library), speaker().output),
      createRecordedVoice(forOneGame(library), speaker().output),
    ];
    for (let i = 0; i < 12; i++)
      await Promise.all(booths.map((voice) => voice.speak(foul(library), never())));
    await vi.advanceTimersByTimeAsync(500);
    expect(fetched.filter((url) => url === mp3("w3"))).toHaveLength(1);
    expect(fetched.filter((url) => url === mp3("walt2"))).toHaveLength(1);
    const requests = fetched.length;
    for (const voice of booths) voice.setPaused(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetched.length).toBe(requests);
    for (const voice of booths) voice.setPaused(false);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetched.filter((url) => url === mp3("w2"))).toHaveLength(1);
    expect(fetched.filter((url) => url === mp3("unused"))).toHaveLength(1);
    expect(saved.size).toBe(library.all().length + 2);
    for (const voice of booths) voice.dispose();
  });

  it.each(["saveData", "low space", "storage denied"])(
    "only fetches what is played with %s",
    async (problem) => {
      vi.useFakeTimers();
      const library = await open();
      const estimate = async () => ({ quota: 8_000_000, usage: 1_000_000 });
      if (problem === "storage denied")
        vi.spyOn(caches, "open").mockRejectedValue(new Error("No cache"));
      else
        vi.stubGlobal(
          "navigator",
          Object.create(
            navigator,
            problem === "saveData"
              ? { connection: { value: { saveData: true } } }
              : { storage: { value: { estimate } } },
          ),
        );
      const voice = createRecordedVoice(library, speaker().output);
      if (problem === "saveData") await voice.prepare(foul(library, "color"));
      for (let i = 0; i < 12; i++) expect(await voice.speak(foul(library), never())).toBe(true);
      await vi.advanceTimersByTimeAsync(120_000);
      expect(fetched).toEqual([
        library.starterList,
        library.list,
        ...["w3", "walt2", "walt3"].map(mp3),
      ]);
      voice.dispose();
    },
  );

  it("stops background work offline and resumes without repeating saved files", async () => {
    vi.useFakeTimers();
    const library = await open();
    const voice = createRecordedVoice(library, speaker().output);
    for (let i = 0; i < 12; i++) await voice.speak(foul(library), never());
    await vi.advanceTimersByTimeAsync(5000);
    online = false;
    const count = fetched.length;
    await vi.advanceTimersByTimeAsync(5000);
    expect(fetched.length).toBe(count);
    online = true;
    await voice.speak(foul(library), never());
    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetched.filter((url) => url === mp3("w0"))).toHaveLength(1);
    expect(saved.size).toBe(library.all().length + 2);
    voice.dispose();
  });

  it.each([false, true])(
    "retains heard bytes across offline reload and honors clearance, worker control %s",
    async (worker) => {
      vi.useFakeTimers();
      controlled = worker;
      const library = await open();
      const voice = createRecordedVoice(library, speaker().output);
      const extra = mp3("walt2");
      const at = absolute(extra);
      for (let i = 0; i < 2; i++) await voice.speak(foul(library), never());
      await vi.advanceTimersByTimeAsync(0);
      // Before the starter set is saved, including on the first visit without a worker.
      expect(await saved.get(at)?.clone().text()).toBe(extra);
      expect(writes.filter((url) => url === at)).toHaveLength(worker ? 0 : 1);
      for (let i = 0; i < 10; i++) await voice.speak(foul(library), never());
      await vi.advanceTimersByTimeAsync(120_000);
      expect(fetched.filter((url) => url === extra)).toHaveLength(1);
      expect(saved.has(absolute(library.list))).toBe(true);
      voice.dispose();

      controlled = true;
      online = false;
      const nextGame = async () => {
        const later = await open();
        expect(later.covers("television")).toBe(true);
        const { played, output } = speaker();
        const player = createRecordedVoice(later, output);
        for (let i = 0; i < 2; i++) expect(await player.speak(foul(later), never())).toBe(true);
        await vi.advanceTimersByTimeAsync(0);
        player.dispose();
        return played.mock.calls.flat();
      };
      expect(await nextGame()).toEqual([mp3("w3"), extra]);
      saved.delete(at);
      saved.delete(absolute(mp3("walt3")));
      expect(await nextGame()).toEqual([mp3("w3"), mp3("w3")]);
    },
  );

  it("plays on when the device refuses to cache a take", async () => {
    const library = await open();
    const { played, output } = speaker();
    const voice = createRecordedVoice(library, output);
    const cache = await caches.open(CACHE);
    const denied = vi
      .spyOn(cache, "put")
      .mockRejectedValue(new DOMException("not allowed", "NotAllowedError"));
    vi.spyOn(caches, "open").mockResolvedValue(cache);
    for (let i = 0; i < 2; i++) expect(await voice.speak(foul(library), never())).toBe(true);
    await vi.waitFor(() => expect(denied).toHaveBeenCalledTimes(1));
    expect(played.mock.calls.flat()).toEqual(["w3", "walt2"].map(mp3));
    expect(saved.size).toBe(0);
    voice.dispose();
  });

  it("rejects unknown lines, duplicate takes and paths outside the booth", async () => {
    alternates = {
      play_by_play: { "foul ball": ["w3", "walt2", "walt2", "../outside"], missing: ["other"] },
    };
    const library = await open();
    expect(library.alternates(mp3("w3"))).toEqual([mp3("walt2")]);
    expect(library.all()).not.toContain(mp3("other"));
  });

  it("plays cached originals offline without trying unavailable alternates", async () => {
    saved.set(absolute(mp3("w3")), new Response());
    online = false;
    const library = await open();
    const { played, output } = speaker();
    const voice = createRecordedVoice(library, output);
    for (let i = 0; i < 3; i++) expect(await voice.speak(foul(library), never())).toBe(true);
    expect(played.mock.calls.flat()).toEqual(Array(3).fill(mp3("w3")));
    expect(fetched).toEqual([library.starterList, library.list, mp3("w3")]);
    voice.dispose();
  });

  it.each(["missing", "stuck", "corrupt"])(
    "falls back to the original within the call deadline if a take is %s",
    async (problem) => {
      vi.useFakeTimers();
      const library = await open();
      const { played, output } = speaker();
      const node = output();
      const voice = createRecordedVoice(library, () => node);
      const line = { ...foul(library), within: 400 };
      await voice.speak(line, never());
      if (problem === "missing") missing.add(mp3("walt2"));
      else if (problem === "stuck") stuck.add(mp3("walt2"));
      else vi.spyOn(node.context, "decodeAudioData").mockRejectedValueOnce(new Error("bad audio"));
      const second = voice.speak(line, never());
      await vi.advanceTimersByTimeAsync(400);
      expect(await second).toBe(true);
      expect(fetched).toContain(mp3("walt2"));
      expect(played.mock.calls.flat()).toEqual([mp3("w3"), mp3("w3")]);
      voice.dispose();
    },
  );

  it("never starts a cancelled alternate, or plays only part of a sentence", async () => {
    const library = await open();
    const { played, output } = speaker();
    const voice = createRecordedVoice(library, output);
    await voice.speak(foul(library), never());
    const cancel = new AbortController();
    const result = voice.speak(foul(library), cancel.signal);
    cancel.abort();
    expect(await result).toBe(false);
    const words = "Foul ball. One out.";
    const joined = said(words, library.find("play_by_play", words));
    expect(await voice.speak(joined, never())).toBe(true);
    expect(played.mock.calls.flat()).toEqual(["w3", "walt2", "w7"].map(mp3));
    voice.dispose();
  });
});

describe("a game spoken from recordings", () => {
  it("saves nothing on its own for a game that never asked for the set", async () => {
    vi.useFakeTimers();
    const recordings = await open();
    const voice = createRecordedVoice(recordings, speaker().output, { keep: false });
    for (let i = 0; i < 12; i++) {
      const line = said("Foul ball.", recordings.find("play_by_play", "Foul ball."));
      expect(await voice.speak(line, never())).toBe(true);
    }
    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetched.filter((url) => url.endsWith(".mp3"))).toHaveLength(1);
    voice.dispose();
  });

  it("does not forget a name that was said while it was saving", async () => {
    vi.useFakeTimers();
    const recordings = forOneGame(await open());
    const engine = createRecordedVoice(recordings, speaker().output);
    const say = (text: string) =>
      engine.speak(said(text, recordings.find("play_by_play", text)), never());
    for (let i = 0; i < 12; i++) await say("Foul ball.");
    await vi.advanceTimersByTimeAsync(500);
    await say("Here's Nash.");
    await vi.advanceTimersByTimeAsync(120_000);
    await say("Foul ball.");
    await vi.advanceTimersByTimeAsync(5000);
    expect(saved.has(absolute(`${HERE}nash.mp3`))).toBe(true);
    engine.dispose();
  });

  it("skips a line that cannot be fetched and offers only what the device has", async () => {
    const recordings = forOneGame(await open());
    recordings
      .all()
      .filter((url) => !url.endsWith("/w0.mp3"))
      .forEach((url) => saved.set(absolute(url), new Response()));
    const engine = createRecordedVoice(recordings, speaker().output);
    online = false;
    const lost = said("Oh and one.", recordings.find("play_by_play", "Oh and one."));
    expect(await engine.speak(lost, never())).toBe(false);
    await vi.waitFor(() => expect(says(recordings, "Foul ball.")).toBe(true));
    expect(says(recordings, "Oh and one.")).toBe(false);
    window.dispatchEvent(new Event("online"));
    expect(says(recordings, "Oh and one.")).toBe(true);
    engine.dispose();
  });

  it("loses one line, not the announcers, when a single file is missing", async () => {
    const recordings = forOneGame(await open());
    missing.add(`${HERE}w0.mp3`);
    const engine = createRecordedVoice(recordings, speaker().output);
    const lost = said("Oh and one.", recordings.find("play_by_play", "Oh and one."));
    expect(await engine.speak(lost, never())).toBe(false);
    expect(says(recordings, "Oh and one.")).toBe(false);
    expect(says(recordings, "Foul ball.")).toBe(true);
    engine.dispose();
  });

  it.each(["running", "closed"])(
    "gives up a recording that can't be decoded, unless the sound was closed (%s)",
    async (state) => {
      const library = await open();
      const node = speaker().output();
      Object.assign(node.context, { state });
      vi.spyOn(node.context, "decodeAudioData").mockRejectedValueOnce(new Error("bad audio"));
      const engine = createRecordedVoice(library, () => node);
      const words = "Oh and one.";
      const line = said(words, library.find("play_by_play", words));
      expect(await engine.speak(line, never())).toBe(false);
      expect(says(library, words)).toBe(state === "closed");
      expect(says(library, "Foul ball.")).toBe(true);
      engine.dispose();
    },
  );

  it("drops a call that would come too late, and never says half of one", async () => {
    vi.useFakeTimers();
    const recordings = forOneGame(await open());
    stuck.add(`${HERE}w1.mp3`);
    const { played, output } = speaker();
    const engine = createRecordedVoice(recordings, output);
    const text = "Just misses. One and two.";
    const result = engine.speak(said(text, recordings.find("play_by_play", text)), never());
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toBe(false);
    expect(played).not.toHaveBeenCalled();
    engine.dispose();
  });

  it("saves nothing more once the announcers are turned off, and carries on later", async () => {
    vi.useFakeTimers();
    const recordings = forOneGame(await open());
    const engine = createRecordedVoice(recordings, speaker().output);
    const line = said("Foul ball.", recordings.find("play_by_play", "Foul ball."));
    for (let i = 0; i < 12; i++) await engine.speak(line, never());
    await vi.advanceTimersByTimeAsync(5000);
    engine.setVolume(0);
    await vi.advanceTimersByTimeAsync(1000);
    const before = saved.size;
    expect(before).toBeGreaterThan(5);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(saved.size).toBe(before);
    engine.setVolume(1);
    await engine.speak(line, never());
    await vi.advanceTimersByTimeAsync(120_000);
    expect(saved.size).toBe(recordings.all().length + 2);
    engine.dispose();
  });

  it("leaves the game to the other voices when hardly anything is on the device", async () => {
    online = false;
    const library = await open();
    expect(library.covers("television")).toBe(false);
  });

  it("does not give up a line because the connection failed once", async () => {
    const recordings = forOneGame(await open());
    stuck.add(`${HERE}w0.mp3`);
    await recordings.lost(`${HERE}w0.mp3`, false);
    expect(says(recordings, "Oh and one.")).toBe(true);
  });

  it("reads the list Baseball Legends has today, and leaves one of a later format alone", () => {
    const list = manifest();
    expect(isManifest(list)).toBe(true);
    expect(isManifest({ ...list, format: 1 })).toBe(true);
    expect(isManifest({ ...list, format: 2 })).toBe(false);
    expect(isManifest(null)).toBe(false);
    expect(isManifest({ styles: ["radio"] })).toBe(false);
  });

  it("asks the game whether the device is full, and hands it every file to keep", async () => {
    const put = vi.fn(async () => undefined);
    let full = false;
    const own = createSavedVoices({ cacheName: CACHE, put, isFull: () => full });
    await own.keep(`${HERE}a.mp3`, new ArrayBuffer(4));
    expect(put).toHaveBeenCalledTimes(1);
    full = true;
    await own.keep(`${HERE}b.mp3`, new ArrayBuffer(4));
    expect(put).toHaveBeenCalledTimes(1);
    expect(own.canDownload()).toBe(false);
  });

  it.each([408, 429, 500, 503, 599, 404])(
    "continues past HTTP %i and retries temporary failures on the next line",
    async (status) => {
      vi.useFakeTimers();
      const library = await open();
      const voice = createRecordedVoice(library, speaker().output);
      const usual = fetch;
      const failed = mp3("w0");
      let attempts = 0;
      vi.stubGlobal("fetch", (url: string) =>
        url === failed && ++attempts === 1
          ? Promise.resolve(new Response(null, { status }))
          : usual(url),
      );
      for (let i = 0; i < 12; i++) await voice.speak(foul(library), never());
      await vi.advanceTimersByTimeAsync(120_000);
      expect(saved.has(absolute(failed))).toBe(false);
      expect(saved.has(absolute(mp3("nash")))).toBe(true);
      expect(attempts).toBe(1);
      await voice.speak(foul(library), never());
      await vi.advanceTimersByTimeAsync(120_000);
      expect(attempts).toBe(status === 404 ? 1 : 2);
      expect(saved.has(absolute(failed))).toBe(status !== 404);
      expect(fetched.filter((url) => url === mp3("nash"))).toHaveLength(1);
      voice.dispose();
    },
  );

  it("starts after three seconds, keeps older audio and learns late names", async () => {
    vi.useFakeTimers();
    const full = Promise.withResolvers<Response>();
    const small = manifest();
    small.clips.color = {};
    small.clips.play_by_play = { "foul ball": "w3" };
    delete small.names;
    const usual = fetch;
    vi.stubGlobal("fetch", (url: string) =>
      url.endsWith("manifest.json")
        ? full.promise
        : url.endsWith("starter.json")
          ? Promise.resolve(Response.json(small))
          : usual(url),
    );
    const old = absolute(mp3("nash"));
    saved.set(old, new Response("old"));
    const library = createVoiceLibrary(HERE, { saved: saves.has });
    const began = vi.fn();
    void library.ready().then(began);
    await vi.advanceTimersByTimeAsync(2999);
    expect(began).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(began).toHaveBeenCalledOnce();
    expect(library.find("play_by_play", "Here's Nash.")).toBeNull();
    const voice = createRecordedVoice(library, speaker().output);
    for (let i = 0; i < 12; i++) await voice.speak(foul(library), never());
    await vi.advanceTimersByTimeAsync(2000);
    expect(saved.has(old)).toBe(true);
    expect(saved.has(absolute(library.starterList))).toBe(true);
    expect(saved.has(absolute(library.list))).toBe(false);
    full.resolve(Response.json(manifest()));
    await vi.advanceTimersByTimeAsync(0);
    expect(library.find("play_by_play", "Here's Nash.")).toEqual([mp3("nash")]);
    voice.dispose();
  });

  it("keeps the list that its files belong to when the site changes meanwhile", async () => {
    vi.useFakeTimers();
    const library = await open();
    const voice = createRecordedVoice(library, speaker().output);
    alternates = { play_by_play: { "foul ball": ["newer"] } };
    const line = said("Foul ball.", library.find("play_by_play", "Foul ball."));
    for (let i = 0; i < 12; i++) await voice.speak(line, never());
    await vi.advanceTimersByTimeAsync(120_000);
    const kept = await saved.get(absolute(library.list))?.text();
    expect(kept).toBe(library.listText());
    expect(kept).not.toContain("newer");
    voice.dispose();
  });

  it("plays at the volume it is given", async () => {
    const library = await open();
    const { output } = speaker();
    const node = output();
    const gain = vi.spyOn(node.context, "createGain");
    const voice = createRecordedVoice(library, () => node, { keep: false });
    voice.setVolume(0.2);
    const line = said("Foul ball.", library.find("play_by_play", "Foul ball."));
    expect(await voice.speak(line, never())).toBe(true);
    expect(gain.mock.results[0].value.gain.value).toBe(0.2);
    voice.dispose();
  });

  it("removes recordings that a new list no longer has", async () => {
    vi.useFakeTimers();
    saved.set(absolute(`${HERE}old.mp3`), new Response());
    const library = await open();
    const voice = createRecordedVoice(library, speaker().output);
    const line = said("Foul ball.", library.find("play_by_play", "Foul ball."));
    for (let i = 0; i < 12; i++) await voice.speak(line, never());
    await vi.advanceTimersByTimeAsync(120_000);
    expect(saved.has(absolute(`${HERE}old.mp3`))).toBe(false);
    voice.dispose();
  });
});
