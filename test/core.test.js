import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sports,
  portal,
  encodeBackup,
  decodeBackup,
  transferPair,
  transferMessage,
  matchesTransfer,
} from "@gumlark/blipit-core";

test("backups round trip and reject damaged, unknown and wrong-game data", async () => {
  const data = { saves: [{ team: "Montréal", position: 0 }] };
  const file = await encodeBackup("legends", data);
  assert.deepEqual((await decodeBackup(file, "legends")).data, data);
  for (const bad of [
    "{",
    "null",
    "{}",
    file.replace("Montréal", "Elsewhere"),
    file.replace('"version":1', '"version":2'),
  ])
    await assert.rejects(decodeBackup(bad, "legends"));
  await assert.rejects(decodeBackup(file, "dynasty"));
});
test("only the requested host, tab and protocol can deliver progress", () => {
  const source = {};
  const event = { data: transferMessage("progress", "text"), source, origin: portal };
  assert.ok(matchesTransfer(event, source, portal, "progress"));
  for (const patch of [
    { source: {} },
    { origin: portal + ".example" },
    { data: null },
    { data: { type: "progress" } },
  ])
    assert.equal(matchesTransfer({ ...event, ...patch }, source, portal, "progress"), false);
  assert.equal(matchesTransfer(event, source, portal, "ready"), false);
  assert.equal(matchesTransfer({ ...event, source: null }, null, portal, "progress"), false);
  assert.equal(transferPair(portal).to, sports[0].url);
  assert.equal(transferPair(sports[0].url).from, portal);
  assert.equal(transferPair("https://staging.blipit.net").to, "https://staging.legends.blipit.net");
  for (const url of ["http://blipit.net", portal + ".example", sports[1].url, "null"])
    assert.equal(transferPair(url), null);
});
import { themeTokens, renderSportCard } from "@gumlark/blipit-core";
test("a third sport changes its entire brand without changing the component", () => {
  const sport = {
    id: "rally",
    sport: "Tennis",
    name: "Serve & Rally",
    url: "/rally/",
    art: {
      wordmark: "./title.svg",
      crest: "./ball.svg",
      phone: "./small.webp",
      scene: "./court.webp",
    },
    tagline: "<Match point>",
    theme: {
      accent: "#ee9988",
      font: "Inter, sans-serif",
      phonePosition: "25% center",
      logoRatio: "3 / 1",
    },
  };
  const html = renderSportCard(sport);
  for (const part of [
    "ball.svg",
    "title.svg",
    "court.webp",
    "small.webp",
    "Play Tennis",
    "Serve &amp; Rally",
    "--blipit-accent:#ee9988",
    "--blipit-phone-position:25% center",
    "&lt;Match point&gt;",
  ])
    assert.ok(html.includes(part), part);
  assert.throws(() => themeTokens({ accent: "red;background:orange" }));
  assert.throws(() => renderSportCard({ ...sport, url: "javascript:bad()" }));
});
