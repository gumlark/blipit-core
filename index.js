/** The public directory contains no user or installation identifiers. */
export const sports = Object.freeze([
  Object.freeze({
    id: "legends",
    sport: "Baseball",
    name: "Baseball Legends",
    url: "https://legends.blipit.net",
  }),
  Object.freeze({
    id: "dynasty",
    sport: "Hockey",
    name: "Hockey Dynasty",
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
const encoder = new TextEncoder();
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
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

function asset(value) {
  if (typeof value !== "string" || !value || !/^https?:$/.test(new URL(value, portal).protocol))
    throw new TypeError("Use a web URL or relative path for artwork and destinations.");
  return escape(value);
}
const variables = [
  "accent",
  "deep",
  "ink",
  "cream",
  "focus",
  "font",
  "display",
  "radius",
  "position",
  "phonePosition",
  "logoWidth",
  "logoRatio",
  "logoFit",
];
/** Theme tokens work in a server-rendered page, a framework component or a live DOM. */
export function themeTokens(theme) {
  return Object.fromEntries(
    variables.flatMap((key) => {
      const value = theme[key];
      if (value == null) return [];
      if (
        typeof value !== "string" ||
        !/^[A-Za-z0-9 #%,.()_+\-/'"]+$/.test(value) ||
        /url\s*\(/i.test(value)
      )
        throw new TypeError("Invalid theme value for " + key);
      return [["--blipit-" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), value]];
    }),
  );
}
function attributes(config) {
  const css = Object.entries(themeTokens(config.theme ?? {}))
    .map(([key, value]) => key + ":" + value)
    .join(";");
  return 'data-game="' + escape(config.id) + '" style="' + escape(css) + '"';
}

export function renderBrand(config) {
  const art = config.art;
  const crest = art.crest ? '<img class="blipit-crest" src="' + asset(art.crest) + '" alt="">' : "";
  return (
    '<span class="blipit-brand" ' +
    attributes(config) +
    ">" +
    crest +
    '<span class="blipit-stamp"><img src="' +
    asset(art.wordmark) +
    '" alt="' +
    escape(config.name) +
    '"></span></span>'
  );
}

export function renderSportCard(config) {
  const { art } = config;
  const small = art.phone
    ? '<source media="(max-width: 560px)" srcset="' + asset(art.phone) + '">'
    : "";
  return (
    '<article class="blipit-card" ' +
    attributes(config) +
    ">" +
    "<picture>" +
    small +
    '<img class="blipit-scene" src="' +
    asset(art.scene) +
    '" alt=""></picture>' +
    '<div class="blipit-copy"><h2>' +
    renderBrand(config) +
    "</h2>" +
    "<p>" +
    escape(config.tagline) +
    "</p>" +
    '<a class="blipit-action" href="' +
    asset(config.url) +
    '">' +
    escape(config.action || "Play " + config.sport) +
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a></div></article>'
  );
}
