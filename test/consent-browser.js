/* global window, document */
import { createHash } from "node:crypto";
import { build } from "esbuild";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

export async function checkConsent(chrome) {
  const resolve = createRequire(import.meta.url).resolve;
  const { outputFiles } = await build({
    stdin: {
      contents: `
 import {consentMarkup,bindConsent} from "@gumlark/blipit-components/consent";
 import {startVisits} from "@gumlark/blipit-core/visits";
 const root=document.querySelector("main");

 window.filter=startVisits(window,{enabled:true,game:"benchboss",host:location.hostname,project:{server:"https://e.gumlark.com",token:"synthetic"},profiles:true,recording:true,pageOf:path=>path});
 const state=window.blipitReport;
 window.state=state;
 window.sent=[];
 state.attach(e=>window.sent.push(e));
 root.innerHTML=consentMarkup({mode:"recording"});
 bindConsent(root,state.setAnswer);

 `,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  });
  const ctx = await chrome.newContext({ userAgent: "Synthetic player", serviceWorkers: "block" });
  try {
    const unexpected = [];
    let withdrawals = 0,
      leases = 0;
    const headers = {
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Origin": "https://benchboss.blipit.net",
      "Access-Control-Allow-Methods": "POST",
      "Access-Control-Allow-Headers": "X-Blipit-Intent",
    };
    await ctx.route("**/*", async (route) => {
      const request = route.request();
      const endpoint = "https://profiles.blipit.net/api/";
      if ([endpoint + "withdraw", endpoint + "lease"].includes(request.url())) {
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        assert.equal(request.method(), "POST");
        assert.equal(request.headers()["x-blipit-intent"], "1");
        if (request.url() === endpoint + "withdraw") {
          withdrawals++;
          return route.fulfill({ status: 204, headers });
        }
        leases++;
        const cookies = Object.fromEntries((await ctx.cookies()).map((c) => [c.name, c.value]));
        const { at, hockey, hockeyReplay } = JSON.parse(decodeURIComponent(cookies.blipit_player));
        assert.equal(hockey, 1);
        assert.equal(hockeyReplay, 1);
        const binding = createHash("sha256").update(cookies.blipit_id).digest("hex");
        return route.fulfill({
          headers,
          json: { binding, checkedAt: Date.now() - 500, expiresAt: at + 365 * 86400000 },
        });
      }
      if (
        !["https://benchboss.blipit.net/", "https://legends.blipit.net/"].includes(
          route.request().url(),
        )
      ) {
        unexpected.push(route.request().resourceType());
        return route.abort();
      }
      return route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><html lang="en"><title>Consent</title><main></main></html>',
      });
    });
    await ctx.addInitScript(() => Object.defineProperty(navigator, "webdriver", { value: false }));
    const page = await ctx.newPage();
    const other = await ctx.newPage();
    await other.goto("https://legends.blipit.net/");
    await other.evaluate(() => {
      document.cookie =
        "blipit_player=" +
        encodeURIComponent(JSON.stringify({ a: "yes", at: Date.now() })) +
        "; Path=/; Domain=blipit.net; Secure";
    });
    await page.goto("https://benchboss.blipit.net/");
    await page.addStyleTag({ path: resolve("@gumlark/blipit-components/consent.css") });
    await page.addScriptTag({ content: outputFiles[0].text });
    assert.equal(await page.evaluate(() => window.state.answer), undefined);
    assert.equal(leases, 0);
    assert.equal(
      await page.evaluate(() => {
        window.state("$pageview", {}, "/");
        return window.sent[0].properties.sport;
      }),
      "hockey",
    );
    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height });
      const details = page.getByRole("button", { name: "What we count" });
      await details.press("Enter");
      assert.equal(await details.getAttribute("aria-expanded"), "true");
      assert.equal(
        await page.evaluate(
          () =>
            document.querySelector("main").scrollWidth <=
            document.querySelector("main").clientWidth,
        ),
        true,
      );
      await details.press("Space");
    }
    await page.getByRole("button", { name: "Close" }).click();
    assert.equal(await page.evaluate(() => window.state.answer), "no");
    await page.waitForFunction(() => !localStorage.getItem("blipit:profileWithdrawal"), null, {
      timeout: 5000,
    });
    const before = withdrawals;
    await page.getByRole("button", { name: "OK" }).click();
    await page.waitForFunction(() => window.state.canRecord(), null, { timeout: 5000 });
    assert.equal(
      await page.evaluate(() => window.state.browserProfileId() === window.state.tabId),
      true,
    );
    assert.equal(await page.evaluate(() => window.state.answer), "yes");
    // A returning player can open a page before their receipt check completes.
    // Delay the response, even on a fast machine, and use only the public reporter.
    async function returningVisit() {
      await page.reload();
      await page.evaluate(() => {
        const request = window.fetch.bind(window);
        const gate = new Promise((resolve) => {
          window.releaseLease = resolve;
        });
        window.fetch = async (...args) => {
          const response = await request(...args);
          if (args[0].endsWith("/lease")) {
            window.leaseReceived = true;
            await gate;
          }
          return response;
        };
      });
      await page.addScriptTag({ content: outputFiles[0].text });
      await page.evaluate(() => {
        window.state("$pageview", { private: "discard" }, "/teams?private");
      });
      await page.waitForFunction(() => window.leaseReceived, null, { timeout: 5000 });
      assert.equal(await page.evaluate(() => window.sent.length), 0);
    }
    await returningVisit();
    await page.evaluate(() => window.releaseLease());
    await page.waitForFunction(() => window.state.canRecord(), null, { timeout: 5000 });
    const sent = await page.evaluate(() => window.sent);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].properties.$pathname, "/teams");
    assert.equal(JSON.stringify(sent).includes("private"), false);
    await returningVisit();
    await ctx.setOffline(true);
    await other.evaluate(() => {
      document.cookie =
        "blipit_player=" +
        encodeURIComponent(JSON.stringify({ a: "off" })) +
        "; Path=/; Domain=blipit.net; Secure";
    });
    await other.close();
    assert.equal(
      await page.evaluate(() => {
        window.state.readAnswer();
        return window.state.answer;
      }),
      "off",
    );
    assert.equal(withdrawals, before);
    assert.equal(
      await page.evaluate(() => window.state.canSend() || window.state.canRecord()),
      false,
    );
    await page.evaluate(() => window.releaseLease());
    await ctx.setOffline(false);
    await page.waitForFunction(() => !localStorage.getItem("blipit:profileWithdrawal"), null, {
      timeout: 5000,
    });
    assert.equal(withdrawals, before + 1);
    assert.equal(await page.evaluate(() => window.sent.length), 0);
    assert.deepEqual(unexpected, []);
  } finally {
    await ctx.close();
  }
}
