import { createAnalytics, type AnalyticsEvent, type Track } from "@gumlark/blipit-core/analytics";

type Game = "legends" | "dynasty";
type Grant = { browserId: string; expiresAt: number; offline: true; production: true };
type Options = { app: Game; token: string; grant: () => Grant | undefined };
type Row = {
  event: AnalyticsEvent<Game>;
  uuid: string;
  time: number;
  attempts: number;
  next: number;
};
const DAY = 86400000;
const limit = 100;
const bytes = 32768;
const store = "pending";
const key = "events";
const encoder = new TextEncoder();
const uuid7 = /^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const uuid4 = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function validate(app: Game, row: Row, now: number): Row | undefined {
  if (
    !row ||
    row.event?.app !== app ||
    typeof row.uuid !== "string" ||
    !uuid4.test(row.uuid) ||
    !Number.isSafeInteger(row.time) ||
    row.time > now ||
    now - row.time >= DAY ||
    !Number.isInteger(row.attempts) ||
    row.attempts < 0 ||
    row.attempts >= 6 ||
    !Number.isSafeInteger(row.next) ||
    row.next < 0
  )
    return;
  let valid: Row | undefined;
  createAnalytics({
    app,
    enabled: () => true,
    send(event) {
      valid = { event, uuid: row.uuid, time: row.time, attempts: row.attempts, next: row.next };
    },
  })(row.event.name, row.event.details);
  return valid;
}

/** One short-lived connection per operation. A blocked upgrade must not block play. */
async function access(name: string, action: (s: IDBObjectStore) => IDBRequest) {
  return new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    let expired = false;
    const fail = () => {
      expired = true;
      clearTimeout(timeout);
      reject(new Error("Storage unavailable"));
    };
    let transaction: IDBTransaction | undefined;
    const timeout = setTimeout(() => {
      fail();
      try {
        transaction?.abort();
      } catch {
        /* Already completed. */
      }
    }, 3000);
    open.onerror = open.onblocked = fail;
    open.onupgradeneeded = () => open.result.createObjectStore(store);
    open.onsuccess = () => {
      const db = open.result;
      if (expired) {
        db.close();
        return;
      }
      try {
        const tx = db.transaction(store, "readwrite");
        transaction = tx;
        const request = action(tx.objectStore(store));
        tx.oncomplete = () => {
          clearTimeout(timeout);
          resolve(request.result);
        };
        tx.onabort = tx.onerror = fail;
      } catch {
        fail();
      } finally {
        db.close();
      }
    };
  });
}

/** Consent binding, not protection from another script running in the same origin.
 * Neither the ID nor a digest of it is written to the outbox. */
async function storageKey(id: string, scope: string) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(id), "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(scope),
      info: encoder.encode("blipit-offline-v1"),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function createOfflineQueue({ app, token, grant }: Options) {
  const host = app === "legends" ? ["blipit.net", "legends.blipit.net"] : ["dynasty.blipit.net"];
  const name = "blipit:offline:" + app;
  const scope = [location.origin, app, token].join("/");
  let closed = false,
    generation = 0,
    inflight: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = 0;
  const inScope = () =>
    ["legends", "dynasty"].includes(app) &&
    location.protocol === "https:" &&
    !location.port &&
    host.includes(location.hostname) &&
    !new URLSearchParams(location.search).has("count");
  const current = () => {
    try {
      if (
        closed ||
        !inScope() ||
        !token ||
        !navigator.locks ||
        !crypto.subtle ||
        navigator.doNotTrack === "1" ||
        (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl
      )
        return;
      const g = grant();
      if (
        g?.offline === true &&
        g.production === true &&
        Number.isSafeInteger(g.expiresAt) &&
        g.expiresAt > Date.now() &&
        uuid7.test(g.browserId)
      )
        return g.browserId + "@" + g.expiresAt;
    } catch {
      /* A blocked choice is never permission. */
    }
  };
  const clear = () => access(name, (s) => s.clear());
  const later = (ms: number) => {
    clearTimeout(timer);
    if (!closed) timer = setTimeout(() => void flush(), Math.max(1, ms));
  };
  const update = async (id: string, epoch: number, add?: Row) => {
    const active = () => generation === epoch && id === current();
    if (!active()) return false;
    const secret = await storageKey(id, scope);
    if (!active()) return false;
    const saved = (await access(name, (s) => {
      if (!active()) throw new Error("Permission changed");
      return s.get(key);
    })) as { iv: Uint8Array<ArrayBuffer>; body: ArrayBuffer } | undefined;
    if (!active()) return false;
    const rows: Row[] = [];
    if (saved) {
      try {
        if (saved.body.byteLength > bytes + 16) throw new Error();
        const raw = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: saved.iv },
          secret,
          saved.body,
        );
        const parsed = JSON.parse(new TextDecoder().decode(raw));
        if (Array.isArray(parsed))
          for (const row of parsed.slice(0, limit)) {
            const clean = validate(app, row, Date.now());
            if (clean) rows.push(clean);
          }
      } catch {
        /* Previous consent, damaged data or a different project. Never relabel it. */
      }
    }
    if (!active()) return false;
    let again = false;
    if (add) {
      if (
        rows.length < limit &&
        validate(app, add, Date.now()) &&
        encoder.encode(JSON.stringify([...rows, add])).length <= bytes
      )
        rows.push(add);
      if (rows.length) later(Math.max(1, rows[0].time + DAY - Date.now()));
    } else if (rows.length) {
      const first = rows[0];
      if (!navigator.onLine || first.next > Date.now()) {
        later(
          Math.min(first.time + DAY - Date.now(), navigator.onLine ? first.next - Date.now() : DAY),
        );
      } else {
        // A beacon gives no acknowledgement. Send one event to the approved capture proxy.
        const ctrl = new AbortController();
        inflight = ctrl;
        const timeout = setTimeout(() => ctrl.abort(), 8000);
        let accepted = false;
        try {
          const response = await fetch("https://e.gumlark.com/i/v0/e/", {
            method: "POST",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            redirect: "error",
            signal: ctrl.signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              api_key: token,
              uuid: first.uuid,
              event: first.event.name,
              timestamp: new Date(first.time).toISOString(),
              properties: {
                ...first.event.details,
                app,
                environment: "production",
                distinct_id: id.split("@")[0],
                $geoip_disable: true,
                $process_person_profile: false,
              },
            }),
          });
          accepted = response.ok;
        } catch {
          /* A response can be lost after ingestion. Reuse the event UUID. */
        } finally {
          clearTimeout(timeout);
          inflight = undefined;
        }
        if (!active()) return false;
        if (accepted || ++first.attempts >= 6) {
          rows.shift();
          again = rows.length > 0;
        } else {
          first.next = Date.now() + Math.min(60000 * 2 ** (first.attempts - 1), 3600000);
          later(Math.min(first.next, first.time + DAY) - Date.now());
        }
      }
    }
    if (!active()) return false;
    if (rows.length === 0) {
      if (saved) await clear();
      return false;
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      secret,
      encoder.encode(JSON.stringify(rows)),
    );
    if (!active()) return false;
    await access(name, (s) => {
      if (!active()) throw new Error("Permission changed");
      return s.put({ iv, body }, key);
    });
    return again;
  };
  const forget = async () => {
    generation++;
    inflight?.abort();
    clearTimeout(timer);
    try {
      await navigator.locks.request(
        name,
        () =>
          new Promise<void>((resolve) => {
            const req = indexedDB.deleteDatabase(name);
            req.onsuccess = req.onblocked = req.onerror = () => resolve();
          }),
      );
    } catch {
      /* Storage blocked. */
    }
  };
  const run = async (add?: Row) => {
    const epoch = generation;
    const id = current();
    if (!id) {
      if (!closed && inScope()) await forget();
      return;
    }
    try {
      let more = true;
      while (more && id === current() && epoch === generation)
        more = await navigator.locks.request(name, () => update(id, epoch, add));
    } catch {
      /* Best effort. No alternate sender or unbounded retry. */
    }
  };
  const flush = () => run();
  const track: Track<Game> = createAnalytics({
    app,
    enabled: () => !!current() && !navigator.onLine && pending < limit,
    send(event) {
      const row = { event, time: Date.now(), uuid: crypto.randomUUID(), attempts: 0, next: 0 };
      pending++;
      return run(row).finally(() => {
        pending--;
        if (!closed && navigator.onLine) later(1);
      });
    },
  });
  const sync = () => {
    if (!current()) inflight?.abort();
    void flush();
  };
  window.addEventListener("online", sync);
  window.addEventListener("pageshow", sync);
  window.addEventListener("storage", sync);
  window.addEventListener("focus", sync);
  void flush();
  return {
    track,
    flush,
    forget,
    close() {
      closed = true;
      generation++;
      inflight?.abort();
      clearTimeout(timer);
      window.removeEventListener("online", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("focus", sync);
    },
  };
}
