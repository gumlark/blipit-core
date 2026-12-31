export interface SavedOptions {
  /**
   * The name of the cache that holds the files. A game that saved voices before must go on with its
   * name, and with the same addresses, or its players download everything again.
   */
  cacheName: string;
  /** Puts a file in the cache. A game can pass its own, to tell the player when it doesn't fit. */
  put?(cache: Cache, url: string, response: Response): Promise<void>;
  /** Whether the device is known to be full. */
  isFull?(): boolean;
  /** Bytes left alone for games and saves. */
  reserve?: number;
}

export interface SaveQueue {
  /** The address of the list of files. */
  list: string;
  /**
   * The list that `known` comes from. A newer one on the site would name files that this page never
   * saves, and an offline game would miss them.
   */
  listText: string | null;
  starterList: string;
  starterText: string;
  /** Saved first, so that a game offline can start. */
  starter: readonly string[];
  known: readonly string[];
  /** Names on the field and other occasional lines. New ones can join while the game goes on. */
  names: Set<string>;
}

export interface SavedVoices {
  /** Those of these files that are on the device. */
  has(urls: readonly string[]): Promise<Set<string>>;
  /** Keeps a take that was heard, whose bytes are already here. */
  keep(url: string, bytes: ArrayBuffer): Promise<void>;
  /** Whether files may be fetched ahead now: online, with room, and not asked to save data. */
  canDownload(): boolean;
  /**
   * Saves the common calls, the list and then the rest, one file each time `quiet` agrees. Files
   * that are there already are never fetched again. Recordings the list no longer has are removed.
   *
   * @returns Whether everything was looked at. If not, call it again later.
   */
  fill(queue: SaveQueue, quiet: () => Promise<boolean>): Promise<boolean>;
}

const FILE_MS = 15_000;
const absolute = (url: string): string => new URL(url, location.href).href;

/** Unknown addresses often answer with the app's own page. */
export const isAudio = (response: Response): boolean =>
  response.ok && (response.headers.get("content-type")?.startsWith("audio/") ?? false);

export const isSavingData = (): boolean =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

// Two parts of a game can overlap while the view changes. Only one may fill a cache.
const filling = new Set<string>();

export const createSavedVoices = ({
  cacheName,
  put = (cache, url, response) => cache.put(url, response),
  isFull = () => false,
  reserve = 8_000_000,
}: SavedOptions): SavedVoices => {
  const open = async (): Promise<Cache | null> =>
    typeof caches === "undefined" ? null : caches.open(cacheName).catch(() => null);
  const hasRoom = async (): Promise<boolean> => {
    if (!navigator.storage?.estimate) return true;
    const { quota, usage } = await navigator.storage.estimate();
    return quota === undefined || usage === undefined || quota - usage > reserve;
  };
  const canDownload = () => navigator.onLine && !isFull() && !isSavingData();
  const has = async (urls: readonly string[]) => {
    const keys = (await (await open())?.keys()) ?? [];
    const there = new Set(keys.map((request) => request.url));
    return new Set(urls.filter((url) => there.has(absolute(url))));
  };

  const fillNow = async (
    { starter, starterList, starterText, list, listText, known, names }: SaveQueue,
    quiet: () => Promise<boolean>,
  ): Promise<boolean> => {
    const cache = await open();
    if (!cache || !(await hasRoom())) return false;
    const have = await has(known);
    let writes = 0;
    let retry = false;
    const ready = async () =>
      (await quiet()) && canDownload() && (writes % 32 !== 0 || (await hasRoom()));
    const save = async (url: string): Promise<boolean> => {
      if (have.has(url)) return true;
      if (!(await ready())) return false;
      have.add(url);
      const key = absolute(url);
      // A line may have been heard since the first look at the cache.
      if (await cache.match(key, { ignoreVary: true })) return true;
      const response = await fetch(url, { signal: AbortSignal.timeout(FILE_MS) }).catch(() => null);
      if (!response || !canDownload()) return false;
      // Keep moving, but let a later line restart the pass after a temporary failure.
      if (
        response.status === 408 ||
        response.status === 429 ||
        (response.status >= 500 && response.status < 600)
      )
        retry = true;
      if (isAudio(response)) {
        await put(cache, key, response);
        writes++;
      }
      return true;
    };
    for (const url of starter) if (!(await save(url))) return false;
    if (!(await ready())) return false;
    const headers = { "content-type": "application/json" };
    await put(cache, absolute(starterList), new Response(starterText, { headers }));
    // Only the full list can tell us which old recordings are safe to remove.
    if (listText === null || !(await ready())) return false;
    await put(cache, absolute(list), new Response(listText, { headers }));
    const wanted = new Set(known.map(absolute));
    const old = (await cache.keys()).filter(({ url }) => url.endsWith(".mp3") && !wanted.has(url));
    await Promise.all(old.map((request) => cache.delete(request)));

    for (const url of known) {
      if (have.has(url)) continue;
      for (const priority of names) {
        if (!(await save(priority))) return false;
        names.delete(priority);
      }
      if (!(await save(url))) return false;
    }
    return !retry;
  };

  return {
    has,
    canDownload,
    async keep(url, bytes) {
      if (isFull()) return;
      const cache = await open();
      if (!cache) return;
      const key = absolute(url);
      const existing = await cache.match(key, { ignoreVary: true });
      if ((existing && isAudio(existing)) || !(await hasRoom())) return;
      await put(cache, key, new Response(bytes, { headers: { "content-type": "audio/mpeg" } }));
    },
    async fill(queue, quiet) {
      const lock = `${cacheName} ${queue.list}`;
      if (filling.has(lock) || !canDownload() || !queue.known.length) return false;
      filling.add(lock);
      try {
        return await fillNow(queue, quiet);
      } finally {
        filling.delete(lock);
      }
    },
  };
};
