/* global window */
import { build } from "esbuild";
import assert from "node:assert/strict";
export async function checkOffline(browser) {
  const js = (
    await build({
      stdin: {
        contents: 'export {createOfflineQueue} from "@gumlark/blipit-core/offline"',
        resolveDir: process.cwd(),
      },
      bundle: true,
      format: "iife",
      globalName: "Blip",
      write: false,
    })
  ).outputFiles[0].text;
  const ctx = await browser.newContext({
    serviceWorkers: "block",
    userAgent: "Mozilla/5.0 (Macintosh) Chrome/143.0",
  });
  const attempts = [],
    requests = [],
    unexpected = [];
  let fail = true;
  const base = "https://legends.blipit.net/";
  await ctx.route("**/*", async (r) => {
    const req = r.request();
    if (req.url() === base || req.url() === "https://dynasty.blipit.net/")
      return r.fulfill({ contentType: "text/html", body: "<title>offline</title>" });
    if (req.url() === "https://e.gumlark.com/i/v1/analytics/events") {
      const headers = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers":
          req.headers()["access-control-request-headers"] ?? "content-type",
        "access-control-allow-methods": "POST",
      };
      if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers });
      assert.equal(req.headers().referer, undefined);
      assert.equal(req.headers().authorization, "Bearer phc_fixture");
      const { batch, created_at } = req.postDataJSON();
      attempts.push({
        created_at,
        id: req.headers()["posthog-request-id"],
        attempt: req.headers()["posthog-attempt"],
        when: req.headers()["posthog-request-timestamp"],
      });
      assert.equal(batch.length, 1);
      requests.push(batch[0]);
      if (fail) {
        fail = false;
        return r.abort("failed");
      }
      return r.fulfill({ json: { results: { [batch[0].uuid]: { result: "ok" } } }, headers });
    }
    unexpected.push(req.url());
    return r.abort();
  });
  try {
    await ctx.addInitScript(() => Object.defineProperty(navigator, "webdriver", { value: false }));
    const first = await ctx.newPage();
    const start = async (p, online = false) => {
      await p.addScriptTag({ content: js });
      await p.evaluate((online) => {
        window.connected = online;
        window.clock = Date.parse("2026-01-01T23:59:45Z");
        Date.now = () => window.clock;
        Object.defineProperty(navigator, "onLine", { get: () => window.connected });
        window.q = window.Blip.createOfflineQueue({
          app: window.location.hostname.startsWith("dynasty.") ? "dynasty" : "legends",
          token: "phc_fixture",
          canDeliver: () => {
            if (window.unavailable) throw Error("unavailable");
            if (window.lastMoment) return window.lastMoment-- === 2;
            return localStorage.getItem("waiting") !== "1";
          },
          grant: () => ({
            production: true,
            offline: localStorage.getItem("ok") === "yes",
            browserId: localStorage.getItem("id"),
            expiresAt: Date.parse("2026-02-01T00:00:00Z"),
          }),
        });
      }, online);
    };
    const id = "01a29f87-3900-7c18-a214-dc5db859a1bf";
    await first.goto(base);
    await first.evaluate((id) => {
      localStorage.setItem("id", id);
      localStorage.setItem("ok", "yes");
    }, id);
    await start(first);
    await first.evaluate(async () => {
      window.q.track("screen_viewed", { screen: "home" });
      window.q.track("team_saved", { how: "new", name: "private" });
      window.q.track("$snapshot", {});
      window.q.track("link_clicked", { link: "dynasty" });
      await window.q.flush();
    });
    assert.deepEqual(requests, []);
    await first.evaluate(() => localStorage.setItem("waiting", "1"));
    await first.reload();
    await start(first, true);
    await first.evaluate(() => window.q.flush());
    assert.equal(requests.length, 0, "pending clearance must retain without sending");
    await first.reload();
    await start(first);
    await first.evaluate(async () => {
      window.connected = true;
      window.dispatchEvent(new Event("online"));
      await window.q.flush();
    });
    assert.equal(requests.length, 0);
    await first.evaluate(async () => {
      window.unavailable = true;
      await window.q.flush();
      window.unavailable = false;
      window.lastMoment = 2;
      await window.q.flush();
    });
    assert.equal(requests.length, 0, "recheck immediately before transport");
    await first.evaluate(async () => {
      localStorage.removeItem("waiting");
      await window.q.flush();
    });
    assert.equal(requests.length, 1);
    const second = await ctx.newPage();
    await second.goto(base);
    await start(second);
    await Promise.all(
      [first, second].map((p) =>
        p.evaluate(async () => {
          window.clock += 61000;
          window.connected = true;
          await window.q.flush();
        }),
      ),
    );
    assert.deepEqual(
      requests.map((r) => r.event),
      ["screen_viewed", "screen_viewed", "link_clicked"],
    );
    assert.deepEqual(requests[0], requests[1]);
    assert.ok(attempts[0].id);
    assert.equal(attempts[0].id, attempts[1].id);
    assert.equal(attempts[0].created_at, attempts[1].created_at);
    assert.notEqual(attempts[0].when, attempts[1].when);
    assert.deepEqual(
      attempts.map((a) => a.attempt),
      ["1", "2", "1"],
    );
    assert.equal(requests[0].timestamp, "2026-01-01T23:59:45.000Z");
    assert.equal(requests[0].distinct_id, id);
    assert.equal(requests[0].options.process_person_profile, false);
    assert.equal(requests[0].options.disable_skew_correction, true);
    assert.notEqual(requests[1].uuid, requests[2].uuid);
    assert.doesNotMatch(JSON.stringify(requests), /private|session_id|\$snapshot|\$set/);
    await first.evaluate(async () => {
      localStorage.setItem("waiting", "1");
      window.connected = false;
      window.q.track("screen_viewed", { screen: "home" });
      await window.q.flush();
      window.connected = true;
      await window.q.flush();
    });
    await second.evaluate(() => localStorage.removeItem("ok"));
    await first.evaluate(() => window.q.flush());
    await first.evaluate(() => localStorage.removeItem("waiting"));
    await first.reload();
    await start(first, true);
    await first.evaluate(() => window.q.flush());
    await first.evaluate(() => localStorage.setItem("ok", "yes"));
    await first.evaluate(() => window.q.flush());
    assert.equal(requests.length, 3, "withdrawn events cannot return after late approval");
    // Hold the actual delivery lock while a second tab revokes the grant.
    await first.evaluate(async () => {
      window.connected = false;
      window.q.track("screen_viewed", { screen: "home" });
      await window.q.flush();
    });
    await second.evaluate(
      () =>
        new Promise((ready) => {
          void navigator.locks.request(
            "blipit:offline:legends",
            () =>
              new Promise((release) => {
                window.unlock = release;
                ready();
              }),
          );
        }),
    );
    await first.evaluate(() => {
      window.connected = true;
      window.draining = window.q.flush();
    });
    await second.evaluate(() => {
      localStorage.removeItem("ok");
      window.unlock();
    });
    await first.evaluate(async () => {
      await window.draining;
      await window.q.flush();
    });
    assert.equal(requests.length, 3);
    await second.evaluate(() => localStorage.setItem("ok", "yes"));
    await first.evaluate(() => window.q.flush());
    assert.equal(requests.length, 3);
    await second.close();
    await first.evaluate(async () => {
      const add = async () => {
        window.connected = false;
        window.q.track("screen_viewed", { screen: "home" });
        await window.q.flush();
      };
      const drain = async () => {
        window.connected = true;
        await window.q.flush();
      };
      await add();
      localStorage.setItem("id", "01a29f87-3900-7c18-a214-dc5db859a1be");
      await drain();
      await add();
      window.clock += 86400001;
      await drain();
      await add();
      localStorage.removeItem("ok");
      await drain();
      localStorage.setItem("ok", "yes");
      await drain();
      await add();
      await window.q.forget();
      await drain();
      await add();
      Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
      await drain();
      window.q.close();
    });
    assert.equal(requests.length, 3);
    const hockey = await ctx.newPage();
    await hockey.goto("https://dynasty.blipit.net/");
    await hockey.evaluate((id) => {
      localStorage.setItem("id", id);
      localStorage.setItem("ok", "yes");
    }, id);
    await start(hockey);
    await hockey.evaluate(async () => {
      window.q.track("screen_viewed", { screen: "home" });
      await window.q.flush();
      sessionStorage.setItem("blipit:count", "test");
      window.connected = true;
      await window.q.flush();
    });
    assert.equal(requests.length, 3);
    await hockey.evaluate(async () => {
      sessionStorage.clear();
      await window.q.flush();
      window.q.close();
    });
    assert.equal(requests.length, 4);
    assert.equal(requests[3].properties.app, "dynasty");
    assert.deepEqual(unexpected, []);
  } finally {
    await ctx.close();
  }
}
