// Binary interchange only. Persistence, game rules and permission to import belong to the host.
export const extension = ".blipit";
export const maxFileBytes = 128 * 1024 * 1024;
const headerSize = 18,
  digestSize = 32,
  maxStamp = 512;
const utf8 = /* @__PURE__ */ new TextEncoder();
const magic = /* @__PURE__ */ utf8.encode("BLIPIT");
const kinds = ["progress", "save", "team", "league", "player", "roster"];
export class SaveFileError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "SaveFileError";
  }
}
const invalid = () => new SaveFileError("format", "Choose a supported .blipit file.");
const damaged = () =>
  new SaveFileError("damaged", "The file is damaged or incomplete. Export it again.");
const large = () => new SaveFileError("size", "This file exceeds the 128 MiB limit.");
const version = () =>
  new SaveFileError("version", "This file needs a different version of BlipIt.");
function validStamp(value) {
  if (
    !value ||
    typeof value.game !== "string" ||
    !/^[a-z][a-z0-9-]{0,47}$/.test(value.game) ||
    !kinds.includes(value.kind) ||
    !Number.isSafeInteger(value.schemaVersion) ||
    value.schemaVersion < 1
  )
    throw invalid();
}
function readJson(bytes) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // Reject excessive nesting before handing data to recursive game validators.
    let depth = 0,
      inString = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inString && ch === "\\") {
        i++;
        continue;
      }
      if (ch === '"') inString = !inString;
      if (inString) continue;
      if ((ch === "[" || ch === "{") && ++depth > 128) throw invalid();
      if (ch === "]" || ch === "}") depth--;
    }
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw invalid();
    return value;
  } catch {
    throw invalid();
  }
}
const hash = async (bytes) =>
  new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", bytes));
async function transform(bytes, decode, limit) {
  const Stream = decode ? globalThis.DecompressionStream : globalThis.CompressionStream;
  if (!Stream)
    throw new SaveFileError("codec", "This browser cannot read compressed BlipIt files.");
  // Small input chunks bound work between checks even for extremely repetitive data.
  let at = 0;
  const source = new globalThis.ReadableStream({
    pull(controller) {
      if (at >= bytes.length) {
        controller.close();
        return;
      }
      const next = Math.min(at + 8192, bytes.length);
      controller.enqueue(bytes.subarray(at, next));
      at = next;
    },
  });
  const reader = source.pipeThrough(new Stream("deflate")).getReader();
  const parts = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw decode ? damaged() : large();
      parts.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    if (error instanceof SaveFileError) throw error;
    throw damaged();
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

export async function encodeFile({ game, kind, schemaVersion, data }) {
  const stamp = { game, kind, schemaVersion, created: new Date().toISOString() };
  validStamp(stamp);
  const meta = utf8.encode(JSON.stringify(stamp));
  const raw = utf8.encode(JSON.stringify(data));
  if (raw.length > maxFileBytes) throw large();
  readJson(raw);
  // Older writers without native compression still produce a framed binary file.
  const codec = globalThis.CompressionStream && globalThis.DecompressionStream ? 1 : 0;
  const payload = codec ? await transform(raw, false, maxFileBytes) : raw;
  const size = headerSize + meta.length + payload.length + digestSize;
  if (size > maxFileBytes) throw large();
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  bytes.set(magic);
  bytes[6] = 1;
  bytes[7] = codec;
  view.setUint16(8, meta.length);
  view.setUint32(10, payload.length);
  view.setUint32(14, raw.length);
  bytes.set(meta, headerSize);
  bytes.set(payload, headerSize + meta.length);
  bytes.set(await hash(bytes.subarray(0, -digestSize)), size - digestSize);
  return bytes;
}

async function parse(input) {
  if (!(input instanceof Uint8Array) && !(input instanceof ArrayBuffer)) throw invalid();
  if (input.byteLength > maxFileBytes) throw large();
  // Snapshot once. The caller may change its buffer while a digest or inflate is pending.
  const bytes = new Uint8Array(input instanceof Uint8Array ? input : new Uint8Array(input));
  if (bytes.length < headerSize + digestSize || !magic.every((v, i) => bytes[i] === v))
    throw invalid();
  if (bytes[6] !== 1 || bytes[7] > 1) throw version();
  const view = new DataView(bytes.buffer);
  const n = view.getUint16(8),
    stored = view.getUint32(10),
    size = view.getUint32(14);
  if (size > maxFileBytes || stored > maxFileBytes) throw large();
  if (
    !n ||
    n > maxStamp ||
    !stored ||
    !size ||
    headerSize + n + stored + digestSize !== bytes.length
  )
    throw damaged();
  const digest = await hash(bytes.subarray(0, -digestSize));
  if (!digest.every((v, i) => v === bytes[bytes.length - digestSize + i])) throw damaged();
  const meta = readJson(bytes.subarray(headerSize, headerSize + n));
  validStamp(meta);
  const { game, kind, schemaVersion, created } = meta;
  if (
    typeof created !== "string" ||
    !Number.isFinite(Date.parse(created)) ||
    new Date(created).toISOString() !== created
  )
    throw invalid();
  if (bytes[7] === 0 && stored !== size) throw damaged();
  return {
    stamp: { game, kind, schemaVersion, created },
    payload: bytes.subarray(headerSize + n, -digestSize),
    codec: bytes[7],
    size,
  };
}
/** Checks the envelope only. A game must still validate the decoded payload. */
export async function inspectFile(input) {
  return (await parse(input)).stamp;
}
export async function decodeFile(input, expected) {
  validStamp(expected);
  const { stamp, payload, codec, size } = await parse(input);
  if (stamp.game !== expected.game)
    throw new SaveFileError("game", "This file belongs to a different BlipIt game.");
  if (stamp.kind !== expected.kind)
    throw new SaveFileError("kind", "This is a different type of BlipIt file.");
  if (stamp.schemaVersion !== expected.schemaVersion) throw version();
  const raw = codec ? await transform(payload, true, size) : payload;
  if (raw.length !== size) throw damaged();
  return { ...stamp, data: readJson(raw) };
}
