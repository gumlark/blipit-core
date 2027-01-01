import { checkStaging } from "./staging-browser.js";
import { checkOffline } from "./offline-browser.js";
import { checkConsent } from "./consent-browser.js";
import { checkGame } from "./game-browser.js";
/* global document */
import { build } from "esbuild";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { sports } from "@gumlark/blipit-core/progress";
import { renderSportCard } from "@gumlark/blipit-components";
const require = createRequire(import.meta.url);
const script = (
  await build({
    entryPoints: ["test/stage.jsx"],
    bundle: true,
    write: false,
    format: "iife",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  })
).outputFiles[0].text;
const svg = await readFile(
  require.resolve("@gumlark/blipit-components/brand/wordmark.svg"),
  "utf8",
);
const art = "https://asset.test/stamp.svg";
const chrome = await chromium.launch({ executablePath: process.env.CHROME || undefined });
try {
  await checkStaging(chrome);
  await checkOffline(chrome);
  await checkConsent(chrome);
  const page = await chrome.newPage({ hasTouch: true, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://asset.test/**", (route) =>
    route.fulfill({ body: svg, contentType: "image/svg+xml" }),
  );
  await page.setContent(
    '<!doctype html><html lang="en"><title>TV and sports</title><style>*{box-sizing:border-box}body{background:#071821;color:white;margin:8px}.blipit-tv{position:relative}canvas{display:block;width:100%;height:90px}</style><main><h1>Choose a sport</h1>' +
      sports
        .map((s) =>
          renderSportCard({
            ...s,
            tagline: "Choose " + s.sport,
            art: { wordmark: art, scene: art, phone: art },
          }),
        )
        .join("") +
      '<div id="stage"></div></main></html>',
  );
  for (const asset of ["@gumlark/blipit-components/theme.css", "@gumlark/blipit-tv/tv.css"])
    await page.addStyleTag({ path: require.resolve(asset) });
  await page.addScriptTag({ content: script });
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await button("Pause").waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    assert.ok(
      await page.evaluate(() =>
        [...document.querySelectorAll("button,a,select")]
          .filter((e) => e.offsetWidth)
          .every((e) => e.offsetHeight >= 44 && e.offsetWidth >= 44),
      ),
    );
    assert.equal(await page.getByLabel("Camera", { exact: true }).isVisible(), width >= 1024);
    const issues = await page.evaluate(async () =>
      (await globalThis.axe.run()).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    );
    assert.deepEqual(issues, []);
    assert.ok(await button("Skip intro and start play").isVisible());
    await button("Pause").tap();
    await button("Resume").press("Enter");
    if (width < 500) {
      const trigger = page.locator(".blipit-more-trigger");
      await trigger.tap();
      await page.keyboard.press("Escape");
      assert.ok(await trigger.evaluate((b) => document.activeElement === b));
      await trigger.tap();
    }
    await button("Settings").tap();
    assert.equal(await page.evaluate(() => document.body.dataset.settings), "opened");
    await page
      .locator(".blipit-transport")
      .getByRole("button", { name: "More", exact: true })
      .tap();
    await button("Close").waitFor();
    await page.keyboard.press("Escape");
    assert.equal(
      await page.evaluate(() => document.activeElement.getAttribute("aria-label")),
      "More",
    );
    await button("Fullscreen").tap();
    await page.getByText("Exit fullscreen", { exact: true }).waitFor();
    await page.keyboard.press("Escape");
    await button("Fullscreen").waitFor();
    console.log(width, "touch, keyboard, fullscreen fallback and axe passed");
  }
  await page.keyboard.press("p");
  await button("Resume").waitFor();
  await page.keyboard.press("p");
  await page.locator("canvas").tap();
  await page.getByText("Hidden controls").waitFor();
  await page.keyboard.press("Shift");
  await page.getByText("Visible controls").waitFor();
  await button("Binoculars").click();
  assert.ok(await page.getByTestId("binoculars").isVisible());
  await button("Binoculars").click();
  assert.equal(await page.getByTestId("binoculars").count(), 0);
  assert.deepEqual(errors, []);
  await checkGame(chrome);
} finally {
  await chrome.close();
}
