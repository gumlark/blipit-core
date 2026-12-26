import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { deflateSync, inflateSync } from "node:zlib";
import {
  decodeFile,
  encodeFile,
  inspectFile,
  SaveFileError,
  maxFileBytes,
  extension,
} from "@gumlark/blipit-saves";
const legends = { game: "legends", kind: "progress", schemaVersion: 1 };
const data = {
  names: ["Río", "東京", "🧢", "a\\"],
  line: "".padEnd(12800, "0"),
  stats: [0, null, 1.25],
};
const code = (value) => (error) => error instanceof SaveFileError && error.code === value;
const digest = (bytes) => createHash("sha256").update(bytes).digest();
function fixture(raw, codec = 1, length = raw.length) {
  const header = Buffer.from("424c49504954010000000000000000000000", "hex");
  const meta = Buffer.from(
    '{"game":"legends","kind":"progress","schemaVersion":1,"created":"2026-12-26T00:00:00.000Z"}',
  );
  const payload = codec ? deflateSync(raw) : raw;
  header[7] = codec;
  header.writeUInt16BE(meta.length, 8);
  header.writeUInt32BE(payload.length, 10);
  header.writeUInt32BE(length, 14);
  const body = Buffer.concat([header, meta, payload]);
  return Buffer.concat([body, digest(body)]);
}
test("compressed round trips preserve sport, scope, schema, date and Unicode", async () => {
  assert.equal(extension, ".blipit");
  for (const game of ["legends", "dynasty", "future-game"])
    for (const kind of ["progress", "team", "league", "save", "player", "roster"]) {
      const stamp = { game, kind, schemaVersion: 3 };
      const bytes = await encodeFile({ ...stamp, data });
      assert.equal(Buffer.from(bytes.slice(0, 6)).toString(), "BLIPIT");
      assert.equal(bytes[7], 1);
      assert.ok(bytes.length < JSON.stringify(data).length);
      const info = await inspectFile(bytes.buffer);
      assert.deepEqual(info, { ...stamp, created: info.created });
      assert.deepEqual(await decodeFile(bytes, stamp), { ...info, data });
      const at = 18 + new DataView(bytes.buffer).getUint16(8);
      assert.deepEqual(JSON.parse(inflateSync(bytes.subarray(at, -32)).toString()), data);
    }
});
test("reads independent binary fixtures, including raw codec and sliced buffers", async () => {
  for (const codec of [0, 1]) {
    const bytes = fixture(Buffer.from(JSON.stringify(data)), codec);
    const view = Buffer.concat([Buffer.from([0]), bytes]).subarray(1);
    assert.deepEqual((await decodeFile(view, legends)).data, data);
  }
});
test("rejects unrelated formats, incorrect scope, damaged and unsupported files", async () => {
  const file = await encodeFile({ ...legends, data });
  for (const [key, value, error] of [
    ["kind", "team", "kind"],
    ["game", "dynasty", "game"],
    ["schemaVersion", 7, "version"],
  ]) {
    await assert.rejects(decodeFile(file, { ...legends, [key]: value }), code(error));
  }
  for (const bad of [
    new TextEncoder().encode(JSON.stringify(data)),
    file.slice(0, 25),
    file.slice(0, -1),
    new Uint8Array([...file, 0]),
  ])
    await assert.rejects(decodeFile(bad, legends), SaveFileError);
  for (const index of [0, 6, 7, 8, 11, 14, 20, file.length - 33, file.length - 1]) {
    const broken = file.slice();
    broken[index] ^= 7;
    await assert.rejects(decodeFile(broken, legends), SaveFileError);
  }
  await assert.rejects(encodeFile({ ...legends, game: "bad/data", data }), code("format"));
});
test("enforces expanded limits and rejects malformed UTF-8, nesting and invalid root data", async () => {
  const raw = Buffer.from(JSON.stringify(data));
  for (const length of [2, raw.length - 1, raw.length + 1, maxFileBytes + 1]) {
    await assert.rejects(decodeFile(fixture(raw, 1, length), legends), SaveFileError);
  }
  for (const bad of [
    "null",
    "45",
    "[]",
    "{",
    '{"x":' + "[".repeat(140) + "0" + "]".repeat(140) + "}",
    Buffer.from([0x7b, 34, 0xff, 34, 58, 49, 125]),
  ]) {
    await assert.rejects(decodeFile(fixture(Buffer.from(bad)), legends), code("format"));
  }
});
test("a browser without stream codecs still writes a binary envelope", async (t) => {
  const original = globalThis.CompressionStream;
  t.after(() => {
    globalThis.CompressionStream = original;
  });
  globalThis.CompressionStream = undefined;
  const bytes = await encodeFile({ ...legends, data });
  assert.equal(bytes[7], 0);
  assert.deepEqual((await decodeFile(bytes, legends)).data, data);
});
