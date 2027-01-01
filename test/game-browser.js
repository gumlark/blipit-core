/* global document */
import { build } from "esbuild";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export async function checkGame(chrome) {
  const { outputFiles } = await build({
    entryPoints: ["test/game-stage.jsx"],
    bundle: true,
    write: false,
    format: "iife",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const errors = [];
  for (const touch of [true, false]) {
    const page = await chrome.newPage({ hasTouch: touch, reducedMotion: "reduce" });
    page.setDefaultTimeout(5000);
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.setContent(
        '<!doctype html><html lang="en"><title>BlipIt game</title><style>*{box-sizing:border-box}html{font-size:14px}body{margin:0;background:#071821;color:#fff;font-family:sans-serif}main{padding:12px}.blipit-tv{position:relative;margin:16px auto;height:250px}</style><div id="root"></div></html>',
      );
      await page.addStyleTag({ path: require.resolve("@gumlark/blipit-tv/tv.css") });
      await page.addScriptTag({ content: outputFiles[0].text });
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const button = (name) => page.getByRole("button", { name, exact: true });
      const focus = async (el) => assert.ok(await el.evaluate((e) => e === document.activeElement));
      const scan = async (width, state) => {
        const issues = await page.evaluate(async () =>
          (await globalThis.axe.run()).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        );
        assert.deepEqual(issues, [], width + " " + state + " " + JSON.stringify(issues));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      };
      for (const width of touch ? [320, 390, 768, 1024, 1440] : [1440]) {
        await page.setViewportSize({ width, height: 844 });
        await page.getByTestId("header-home").waitFor();
        if (width === 390) {
          const bar = page.getByTestId("global-header");
          const padding = await bar.evaluate((el) => el.style.paddingTop);
          for (const value of ["31px", padding]) {
            await bar.evaluate((el, top) => (el.style.paddingTop = top), value);
            await page.waitForFunction(() => {
              const header = document.querySelector('[data-testid="global-header"]');
              const height = document.documentElement.style.getPropertyValue("--header-height");
              return header && height === header.offsetHeight + "px";
            });
          }
        }
        assert.deepEqual(errors, []);
        if (touch) {
          await scan(width, "game");
          if (width === 320) {
            await page.setViewportSize({ width, height: 680 });
            await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
            const list = page.getByRole("list", { name: /League, step/ });
            assert.ok(
              await list.evaluate(
                (el) =>
                  el.scrollWidth <= el.clientWidth &&
                  Array.from(el.querySelectorAll("button")).every((node) => {
                    const box = node.getBoundingClientRect();
                    return (
                      box.left >= 0 &&
                      box.right <= document.documentElement.clientWidth &&
                      box.height >= 44 &&
                      node.scrollWidth <= node.clientWidth
                    );
                  }),
              ),
            );
            await list.getByRole("button", { name: "Divisions" }).press("Enter");
            assert.equal(await list.locator('[aria-current="step"]').textContent(), "Divisions");
            await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
            await page.setViewportSize({ width, height: 844 });
          }
          await button("1. A").focus();
          await page.keyboard.press("ArrowRight");
          await page.keyboard.press("ArrowRight");
          await focus(button("3. A"));
          await page.keyboard.press("ArrowRight");
          await focus(button("3. A"));
          await page.keyboard.press("ArrowLeft");
          await page.keyboard.press("ArrowLeft");
          await focus(button("1. A"));
          assert.ok(
            await page
              .locator("footer a,footer button")
              .evaluateAll(
                (nodes) =>
                  nodes.length >= 6 &&
                  nodes.every(
                    (n) =>
                      n.getBoundingClientRect().width >= 44 &&
                      n.getBoundingClientRect().height >= 44,
                  ),
              ),
          );
          assert.ok(
            await page
              .getByTestId("global-header")
              .locator("a,button")
              .evaluateAll((nodes) =>
                nodes
                  .filter((n) => n.offsetWidth)
                  .every((n) => n.offsetWidth >= 44 && n.offsetHeight >= 44),
              ),
          );
          const more = page.getByTestId("header-more");
          const compact = await more.isVisible();
          if (compact) {
            await more.tap();
            await scan(width, "More");
            await page.keyboard.press("Escape");
            await focus(more);
            await more.press("Enter");
          }
          const settings = page.getByTestId("header-settings");
          await settings.tap();
          await page.getByText("Game settings").waitFor();
          await scan(width, "Settings");
          await page.keyboard.press("Escape");
          await focus(compact ? more : settings);
          await button("Review").press("Enter");
          assert.equal(
            await page
              .locator('[aria-current="step"]')
              .innerText()
              .then((s) => s.toLowerCase()),
            "review",
          );
          await button("Edit team").press("Enter");
          await page.getByRole("dialog", { name: "Team name" }).waitFor();
          await scan(width, "modal");
          await page.keyboard.press("Escape");
          await page.getByRole("dialog").waitFor({ state: "hidden" });
          await focus(button("Edit team"));
        }
        await button("Watch").press("Enter");
        const help = button("More info");
        if (touch) await help.tap();
        else await help.hover();
        await page.getByRole("tooltip").waitFor();
        await scan(width, "tooltip");
        await page.keyboard.press("Escape");
        await page.getByRole("tooltip").waitFor({ state: "hidden" });
        assert.ok(await button("Close").isVisible());
        if (touch) await focus(help);
        await page.keyboard.press("Escape");
        await help.waitFor({ state: "hidden" });
        await focus(button("Watch"));
        console.log(
          width,
          touch ? "touch" : "mouse",
          "game UI, keyboard, focus return and axe passed",
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
}
