/* global document */
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export async function checkStaging(chrome) {
  const context = await chrome.newContext({ hasTouch: true });
  const page = await context.newPage();
  try {
    await context.route("https://stage.test/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/staging.js") {
        return route.fulfill({
          path: require.resolve("@gumlark/blipit-components/staging"),
          contentType: "text/javascript",
        });
      }
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><title>Staging</title>
          <style>body{margin:0}</style><main><h1>Game</h1><button>Play</button></main>
          <script type="module">
            import {createStagingBanner} from "/staging.js";
            const {element,setSignIn}=createStagingBanner(document);
            document.body.prepend(element);
            setSignIn("/login");
            globalThis.clearSignIn=()=>setSignIn(null);
          </script></html>`,
      });
    });
    await page.goto("https://stage.test/");
    await page.addStyleTag({ path: require.resolve("@gumlark/blipit-components/staging.css") });
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const banner = page.getByRole("complementary", { name: "Environment" });
    const link = banner.getByRole("link", { name: "Sign in for updates (new tab)" });
    for (const [width, font] of [
      [1440, 16],
      [320, 16],
      [320, 32],
    ]) {
      await page.setViewportSize({ width, height: 740 });
      await page.evaluate((px) => {
        document.documentElement.style.fontSize = px + "px";
      }, font);
      assert.ok((await link.boundingBox()).height >= 44);
      assert.ok(await banner.evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.deepEqual(
        await page.evaluate(async () =>
          (await globalThis.axe.run(".staging-label")).violations.map((issue) => issue.id),
        ),
        [],
      );
    }
    const popup = page.waitForEvent("popup");
    await link.tap();
    const login = await popup;
    assert.equal(login.url(), "https://stage.test/login");
    assert.equal(await login.evaluate(() => globalThis.opener), null);
    await login.close();
    await page.getByRole("button", { name: "Play" }).focus();
    await page.keyboard.press("Shift+Tab");
    assert.ok(await link.evaluate((el) => el.matches(":focus-visible")));
    await page.evaluate(() => globalThis.clearSignIn());
    assert.ok(await banner.evaluate((el) => el.matches(":focus")));
    await page.keyboard.press("Tab");
    assert.ok(await page.getByRole("button").evaluate((el) => el.matches(":focus")));
  } finally {
    await context.close();
  }
}
