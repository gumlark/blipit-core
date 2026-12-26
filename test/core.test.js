import { test } from "node:test";
import assert from "node:assert/strict";
import { sports, portal, encodeBackup, decodeBackup, transferPair, transferMessage, matchesTransfer } from "../index.js";

test("backups round trip and reject damaged, unknown and wrong-game data", async () => {
  const data = { saves: [{ team: "Montréal", position: 0 }] };
  const file = await encodeBackup("legends", data);
  assert.deepEqual((await decodeBackup(file, "legends")).data, data);
  for (const bad of ["{", "null", "{}", file.replace("Montréal","Elsewhere"),file.replace('"version":1','"version":2')])
    await assert.rejects(decodeBackup(bad, "legends"));
  await assert.rejects(decodeBackup(file, "dynasty"));
});
test("only the requested host, tab and protocol can deliver progress", () => {
  const source = {};
  const event = { data: transferMessage("progress", "text"), source, origin: portal };
  assert.ok(matchesTransfer(event, source, portal, "progress"));
  for (const patch of [{ source: {} }, { origin: portal + ".example" }, { data: null }, { data: {type:"progress"} }])
    assert.equal(matchesTransfer({ ...event, ...patch }, source, portal, "progress"), false);
  assert.equal(matchesTransfer(event, source, portal, "ready"), false);
  assert.equal(matchesTransfer({...event, source: null}, null, portal, "progress"), false);
  assert.equal(transferPair(portal).to, sports[0].url);
  assert.equal(transferPair(sports[0].url).from, portal);
  assert.equal(transferPair("https://staging.blipit.net").to,"https://staging.legends.blipit.net");
  for (const url of ["http://blipit.net", portal + ".example", sports[1].url, "null"])
    assert.equal(transferPair(url), null);
});
