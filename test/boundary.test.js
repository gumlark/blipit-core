import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  themeTokens,
  renderSportCard,
  renderBrand,
  transferPair,
  decodeBackup,
  encodeBackup,
  portal,
  sports,
  maxBackupBytes,
} from "@gumlark/blipit-core";
import base, { browser, node } from "@gumlark/blipit-config/eslint";
import prettier from "@gumlark/blipit-config/prettier";

test("only exact paired hosts share a handoff and the directory is immutable", () => {
  assert.throws(() => sports.push({}));
  assert.throws(() => {
    sports[0].url = "https://invalid.test";
  });
  for (const url of [
    portal + "/",
    "https://blipit.net:8443",
    "https://blipit.net@example.com",
    null,
    undefined,
    "",
  ])
    assert.equal(transferPair(url), null);
  assert.equal(
    transferPair("https://staging.legends.blipit.net").from,
    "https://staging.blipit.net",
  );
});
test("backup format handles Unicode and rejects malformed bodies, stale dates and modified records", async () => {
  assert.equal(maxBackupBytes, 134217728);
  const original = await encodeBackup("legends", { seasons: ["🌎", "שלום"], ok: false });
  const parsed = JSON.parse(original);
  for (const patch of [
    { data: null },
    { created: "invalid" },
    { data: { seasons: [] } },
    { format: "old" },
  ]) {
    await assert.rejects(
      decodeBackup(JSON.stringify({ ...parsed, body: { ...parsed.body, ...patch } }), "legends"),
    );
  }
  for (const file of [null, 123, false, {}, [], undefined])
    await assert.rejects(decodeBackup(file, "legends"));
});
test("themes accept optional artwork without leaking markup or CSS", () => {
  const sport = {
    id: 'test" class="bad',
    name: "Foo 'X'",
    sport: "Baseball",
    tagline: "<b>escape</b>",
    url: "/test",
    art: { scene: "scene.jpg", wordmark: "art.svg" },
  };
  const result = renderSportCard(sport);
  assert.doesNotMatch(result, /<source|blipit-crest|class="bad|<b>/);
  assert.match(renderBrand(sport), /Foo &#39;X&#39;/);
  for (const art of ["javascript:alert()", "data:text/html,hi", "", null]) {
    assert.throws(() => renderBrand({ ...sport, art: { wordmark: art } }));
  }
  assert.deepEqual(themeTokens({ phonePosition: "60% center", logoFit: "cover", unknown: "no" }), {
    "--blipit-phone-position": "60% center",
    "--blipit-logo-fit": "cover",
  });
  for (const value of ["url(https://example.com)", "url (foo)", "red;z-index:1", "!important", 3])
    assert.throws(() => themeTokens({ accent: value }));
});
test("brand exports contain paths and every package carries the family license", async () => {
  const brand = await readFile(
    new URL(import.meta.resolve("@gumlark/blipit-core/brand/wordmark.svg")),
    "utf8",
  );
  assert.equal(brand.match(/<path /g).length, 6);
  assert.doesNotMatch(brand, /<text|<script|href=/);
  const license = await readFile("LICENSE", "utf8");
  for (const pkg of ["core", "components", "config", "tv"])
    assert.equal(await readFile("packages/" + pkg + "/LICENSE", "utf8"), license);
  assert.equal(prettier.printWidth, 100);
  assert.ok(base.length > 2);
  assert.ok(Object.hasOwn(browser.languageOptions.globals, "window"));
  assert.ok(Object.hasOwn(node.languageOptions.globals, "process"));
});
