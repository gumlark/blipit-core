/** The public directory contains no user or installation identifiers. */
export const sports = /* @__PURE__ */ Object.freeze([
  /* @__PURE__ */ Object.freeze({
    id: "legends",
    sport: "Baseball",
    name: "Baseball Legends",
    url: "https://legends.blipit.net",
  }),
  /* @__PURE__ */ Object.freeze({
    id: "dynasty",
    sport: "Hockey",
    name: "Bench Boss Hockey",
    url: "https://dynasty.blipit.net",
  }),
]);

export const portal = "https://blipit.net";

// Pair only corresponding environments. No caller-controlled redirect URLs.
export function transferPair(origin) {
  for (const pair of [
    { from: portal, to: sports[0].url },
    { from: "https://staging.blipit.net", to: "https://staging.legends.blipit.net" },
  ]) {
    if (origin === pair.from || origin === pair.to) return pair;
  }
  return null;
}

const protocol = "blipit-transfer/1";
export function transferMessage(type, payload) {
  return { protocol, type, payload };
}

// Use a single window reference for one transfer. Reject messages from other
// windows even if they belong to the same trusted host.
export function matchesTransfer(event, peer, expectedOrigin, type) {
  return (
    !!peer &&
    event.source === peer &&
    event.origin === expectedOrigin &&
    event.data?.protocol === protocol &&
    event.data.type === type
  );
}

export const maxBackupBytes = 128 * 1024 * 1024;
const encoder = /* @__PURE__ */ new TextEncoder();
const badFormat = () => new Error("This is not a supported BlipIt backup.");
function checkedBytes(value) {
  if (typeof value !== "string") throw badFormat();
  const bytes = encoder.encode(value);
  if (bytes.byteLength > maxBackupBytes) throw new Error("This backup exceeds 128 MB.");
  return bytes;
}
async function checksum(body) {
  const bytes = await globalThis.crypto.subtle.digest(
    "SHA-256",
    checkedBytes(JSON.stringify(body)),
  );
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Integrity check for accidental damage. Always validate game data independently. */
export async function encodeBackup(game, data) {
  const body = {
    format: "blipit-progress",
    version: 1,
    game,
    created: new Date().toISOString(),
    data,
  };
  const file = JSON.stringify({ body, checksum: await checksum(body) });
  checkedBytes(file);
  return file;
}
export async function decodeBackup(file, game) {
  checkedBytes(file);
  let parsed;
  try {
    parsed = JSON.parse(file);
  } catch {
    throw badFormat();
  }
  const body = parsed?.body;
  if (
    body?.format !== "blipit-progress" ||
    body.version !== 1 ||
    body.game !== game ||
    !Number.isFinite(Date.parse(body.created)) ||
    !body.data
  )
    throw badFormat();
  if ((await checksum(body)) !== parsed.checksum)
    throw new Error("The backup is damaged. Try exporting it again.");
  return { created: body.created, data: body.data };
}
