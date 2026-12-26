# BlipIt saves

Use the same .blipit extension for every sport. This package has no runtime dependencies. It runs in browsers with Web Crypto and in Node 22+. Use a secure context or localhost.

```js
import { encodeFile, inspectFile, decodeFile } from "@gumlark/blipit-saves";
const stamp = { game: "legends", kind: "progress", schemaVersion: 1 };
const bytes = await encodeFile({ ...stamp, data: { sample: "Harbor" } });
const info = await inspectFile(bytes);
const { data } = await decodeFile(bytes, stamp);
```

Use the host's expected game, kind and payload schema version when decoding. Check the File size against maxFileBytes before reading it. Use an ArrayBuffer for import and a Blob of type application/octet-stream for export. Ignore filenames when validating. A compressed file needs DecompressionStream support. Keep the schema and application checks in the consumer.

## Container v1

All integers are unsigned big-endian. Offsets 0–5 contain ASCII BLIPIT. Byte 6 holds container version 1. Byte 7 is the codec, 1 for DEFLATE with zlib framing, 0 for uncompressed UTF-8 when native streams are unavailable. At offset 8 a uint16 counts stamp bytes. Offsets 10 and 14 are uint32 lengths of the stored and expanded payload. At offset 18 a UTF-8 JSON stamp of at most 512 bytes records game ID, kind, schemaVersion and ISO creation time. The payload contains one encoded JSON object. The final 32 bytes are SHA-256 of the preceding bytes. Both file and expanded payload are capped at 128 MiB. Nesting is limited to 128 levels.

The digest detects corruption. Files are readable by anyone who has them. Never include accounts, access tokens or live session claims. Inspection verifies framing and digest only. Before writing, validate the game payload, preview the effect, confirm with the player and re-read the staged copy. Only progress restores an entire profile. Save, team, league, player and roster are reserved for scoped importers with their own collision and reference rules. Future online play requires independent server validation, revision checks and authorization.
