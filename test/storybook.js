/* global document, requestAnimationFrame */
import { preview } from "vite";
import { chromium } from "playwright";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { componentStories } from "../stories/componentStories.js";
const require = createRequire(import.meta.url);

// Compare the start page directory with both the public package and Storybook's real index.
async function checkDirectory(stories) {
  const ids = new Set(stories.map((story) => story.id));
  const covered = new Set();
  for (const [id, names] of Object.entries(componentStories)) {
    assert.ok(ids.has(id), "Missing component story: " + id);
    for (const name of names.split(" ")) covered.add(name);
  }
  const { exports } = require("../packages/components/package.json");
  const expected = new Set();
  const support = new Set([
    "afterStudioIntro",
    "createIntroSound",
    "follow",
    "gameTheme",
    "setIntroPlaying",
    "updateInWords",
  ]);
  for (const entry of Object.keys(exports)) {
    if (entry.endsWith("*")) continue; // Assets and deep imports of the same game modules.
    if (entry.endsWith(".css")) {
      expected.add(entry.slice(2));
      continue;
    }
    const api = await import("@gumlark/blipit-components" + entry.slice(1));
    for (const [name, value] of Object.entries(api)) {
      // Includes React contexts, forwardRef and styled components alongside functions.
      if ((typeof value === "function" || value?.$$typeof) && !support.has(name))
        expected.add(name);
    }
  }
  assert.deepEqual(
    [...covered].sort(),
    [...expected].sort(),
    "Update the component directory and stories together",
  );
}

const hosted = process.env.GUIDE_URL;
const server = hosted
  ? null
  : await preview({
      configFile: false,
      base: "/blipit-core/",
      preview: { host: "127.0.0.1", port: 5186, strictPort: true },
      build: { outDir: "storybook-static" },
    });
const base = hosted || server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
try {
  const page = await browser.newPage({
    hasTouch: true,
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 145)));
  const res = await page.request.get(base + "index.json");
  assert.ok(res.ok());
  const entries = Object.values((await res.json()).entries);
  const stories = entries.filter((entry) => entry.type === "story");
  assert.ok(stories.length >= 41);
  await checkDirectory(stories);
  await page.goto(base + "?path=/story/start-here--guide");
  await page
    .frameLocator("#storybook-preview-iframe")
    .getByRole("heading", { name: "Build a BlipIt game" })
    .waitFor({ timeout: 20000 });
  const results = [];
  for (const { id } of stories) {
    await page.goto(base + "iframe.html?id=" + id + "&viewMode=story");
    const root = page.locator("[data-example]").first();
    await root.waitFor();
    await page.waitForLoadState("networkidle");
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    for (const width of [320, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      });
      const { overflow, issues } = await page.evaluate(async () => {
        const scan = () => globalThis.axe.run(document.querySelector(".guide"));
        let report;
        for (let attempt = 0; attempt < 10; attempt++) {
          try {
            report = await scan();
            break;
          } catch (e) {
            if (!String(e).includes("Axe is already running") || attempt === 9) throw e;
            await new Promise((r) => globalThis.setTimeout(r, 150));
          }
        }
        return {
          overflow: document.documentElement.scrollWidth > globalThis.innerWidth,
          issues: report.violations.map((v) => [v.id, v.nodes.map((n) => n.target).slice(0, 3)]),
        };
      });
      if (overflow || issues.length) {
        console.log(id, width, overflow, JSON.stringify(issues));
        results.push(id);
      }
    }
    if (id.startsWith("game-site--consent-")) {
      const panel = page.getByTestId("recording-question");
      await panel
        .getByRole("heading", {
          name: id.endsWith("counts") ? "Can we count your visits?" : "Can we record your visit?",
        })
        .waitFor();
      const details = panel.getByRole("button", { name: "What we count" });
      await details.press("Enter");
      assert.equal(await details.getAttribute("aria-expanded"), "true");
      for (const [name, value] of [
        ["OK", "yes"],
        ["No thanks", "no"],
        ["Don’t count me", "off"],
        ["Close", "no"],
      ]) {
        await panel.getByRole("button", { name, exact: true }).tap();
        await page.getByText("Local answer · " + value).waitFor();
      }
      assert.equal(await panel.getByRole("link").getAttribute("href"), "#policy-preview");
      await panel.getByRole("link").tap();
      await page.getByText("Preview · Privacy policy").waitFor();
    }
    if (id === "game-site--staging-banner") {
      await page.getByRole("link", { name: /Sign in for updates/ }).press("Enter");
      await page.getByText(/Preview · Sign in/).waitFor();
    }
    if (id === "game-site--game-header-and-footer") {
      await page.setViewportSize({ width: 320, height: 700 });
      const more = page.getByRole("button", { name: "More" });
      await more.tap();
      await page.getByRole("button", { name: "Settings" }).tap();
      await page.locator("output", { hasText: "Settings" }).waitFor();
      assert.equal(await more.getAttribute("aria-expanded"), "false");
    }
    if (id === "game-screens--studio-intro-preview") {
      await page.getByText("Play baseball intro").tap();
      await page.getByRole("button", { name: "Skip intro" }).tap();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
    }
    if (id === "game-screens--team-selection") {
      await page.getByRole("combobox").selectOption("bay");
      await page.getByText("Clear selection").tap();
      assert.equal(await page.getByRole("combobox").inputValue(), "");
    }
    if (id === "game-screens--team-name") {
      const save = page.getByText("Save name", { exact: true });
      await save.tap();
      await page.getByRole("alert").waitFor();
      await page.getByLabel("Club name").fill("Harbor");
      await save.tap();
      await page.getByText("Saved · Harbor").waitFor();
    }
    if (id === "game-shell--updates") {
      await page.getByRole("button", { name: "Later" }).tap();
      await page.getByTestId("update-button").tap();
      await page.getByTestId("update-banner").waitFor();
    }
    if (id === "design-boards--catalog") {
      const boards = page.locator("canvas[role=img]");
      assert.equal(await boards.count(), 19);
      assert.ok(
        await boards.evaluateAll((elements) =>
          elements.every((c) => {
            const pixels = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
            const colors = new Set(new Uint32Array(pixels.buffer));
            return colors.size > 2 && !colors.has(0);
          }),
        ),
      );
    }
    if (id === "game-reading-and-editing--help") {
      const search = page.getByRole("searchbox", { name: "Search help" });
      await search.fill("nonsense");
      await page
        .getByRole("status")
        .filter({ hasText: /No results/ })
        .waitFor();
      await search.fill("season");
      await page.getByRole("link", { name: "Start a league" }).press("Enter");
      const url = page.url();
      await page.getByRole("link", { name: "Choose clubs" }).tap();
      assert.equal(page.url(), url);
      assert.equal(await page.locator(":focus").innerText(), "Choose clubs");
      await page.getByRole("link", { name: "All topics" }).press("Enter");
      assert.equal(await search.inputValue(), "season");
      assert.equal(await page.locator(":focus").innerText(), "How to Play");
    }
    if (id === "game-reading-and-editing--preview") {
      const surface = page.getByTestId("look-surface");
      await page.getByRole("button", { name: "Zoom in", exact: true }).tap();
      assert.equal(await surface.getAttribute("data-zoom"), "1.25");
      await surface.press("Home");
      assert.equal(await surface.getAttribute("data-zoom"), "1");
    }
    if (id === "game-backup--backup-panel") {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.addStyleTag({
        content: ".guide .eyebrow { font-family: monospace; font-size: 18px; }",
      });
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= globalThis.innerWidth),
      );
      await page.getByRole("button", { name: "Prepare backup" }).press("Enter");
      const ready = page.waitForEvent("download");
      await page.getByRole("link", { name: "Download backup" }).tap();
      const file = await ready;
      assert.match(file.suggestedFilename(), /\.blipit$/);
      const picker = page.locator("input[type=file]");
      await picker.setInputFiles(await file.path());
      await page.getByRole("heading", { name: "Check your backup" }).waitFor();
      const confirm = page.getByRole("button", { name: "Use this copy" });
      assert.equal(await confirm.isDisabled(), true);
      await page.getByRole("checkbox").press("Space");
      assert.equal(await confirm.isEnabled(), true);
      await confirm.tap();
      await page.getByText(/Sample confirmed/).waitFor();
      await file.delete();
    }
    if (id === "core-analytics--local-events") {
      const demo = page.getByRole("button", { name: "Try baseball link" });
      await demo.press("Enter");
      await page.getByText("Events counted: 0").waitFor();
      await page.getByRole("button", { name: "Count locally" }).press("Space");
      await demo.tap();
      await page.getByText("Events counted: 1").waitFor();
    }
    if (id === "core-progress--backup") {
      await page.getByText("Verify sample").tap();
      await page.getByText(/Harbor.*Day 3/).waitFor();
    }
    if (id === "game-shell--dialogs") {
      await page.getByText("Open settings").press("Enter");
      await page.getByRole("dialog").waitFor();
      await page.keyboard.press("Escape");
      await page.getByText("Settings closed").waitFor();
    }
    if (id === "game-editor--player") {
      const info = page.getByRole("tab", { name: "Info" });
      const gear = page.getByRole("tab", { name: "Gear" });
      await info.press("End");
      assert.equal(await gear.evaluate((el) => el === document.activeElement), true);
      await page.getByRole("radio", { name: "Long" }).check();
      await page.getByRole("radio", { name: "Gold" }).check();
      await gear.press("Home");
      await page.getByRole("slider").press("ArrowRight");
      await gear.tap();
      assert.equal(await page.getByRole("radio", { name: "Long" }).isChecked(), true);
      assert.equal(await page.getByRole("radio", { name: "Gold" }).isChecked(), true);
      await page.getByRole("button", { name: /Next player/ }).tap();
      await page.getByText("Avery").waitFor();
      await page.setViewportSize({ width: 320, height: 680 });
      // The host can enlarge field text while leaving other chrome untouched.
      await page.addStyleTag({
        content:
          ".sample, .sample :is(input,label,span,output,button) {font-size:28px !important;}",
      });
      const panel = page.getByRole("tabpanel");
      const fits = async () =>
        assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
      await fits();
      const lines = (text) =>
        panel.getByText(text, { exact: true }).evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length;
        });
      assert.equal(await lines("Sleeves"), 1);
      const plus = await panel.getByText("+", { exact: true }).boundingBox();
      assert.equal(plus.height, plus.width);
      await info.tap();
      await fits();
      assert.equal(await lines("181 cm"), 1);
    }
    if (id === "leagues-setup--routed-wizard") {
      await page.setViewportSize({ width: 320, height: 680 });
      await page.addStyleTag({ content: "html { font-size: 200%; }" });
      await page.locator("summary").press("Enter");
      await page.getByRole("button", { name: "Re-roll master seed" }).tap();
      assert.equal(await page.getByRole("textbox").inputValue(), "Summit");
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= globalThis.innerWidth),
      );
      await page.getByRole("button", { name: /Next/ }).press("Enter");
      assert.equal(await page.locator(":focus").evaluate((el) => el.tagName), "H1");
      await page.getByText(/Eight generated clubs/).waitFor();
      await page.getByRole("button", { name: /Back/ }).tap();
      await page.locator("summary").press("Space");
      assert.equal(await page.getByRole("textbox").inputValue(), "Summit");
      await page.getByRole("button", { name: /Next/ }).tap();
      await page.getByRole("button", { name: "Create League" }).tap();
      await page.getByText(/Sample league created with seed Summit/).waitFor();
    }
    if (id === "leagues-season--wizard") {
      await page.getByRole("button", { name: "Next", exact: true }).tap();
      await page.getByText(/3 \/ 4/).waitFor();
    }
    if (id === "tv-broadcast--seating") {
      const row = page.getByLabel("Row, front to back"),
        seat = page.getByLabel("Seat along the row");
      assert.equal(await row.inputValue(), "2");
      assert.equal(await seat.inputValue(), "3");
      assert.equal(await seat.getAttribute("aria-valuetext"), "Seat 4");
      await row.press("ArrowRight");
      assert.equal(await row.getAttribute("aria-valuetext"), "Row 4");
      await page.getByRole("button", { name: "Front row" }).tap();
      assert.equal(await seat.getAttribute("aria-valuetext"), "Seat 3");
      assert.equal(await row.getAttribute("aria-valuetext"), "Row 1");
    }
    if (id === "tv-broadcast--transport") {
      await page.getByRole("button", { name: "Pause" }).tap();
      await page.getByText(/Paused ·/).waitFor();
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(results, []);
  console.log(stories.length, "stories passed on mobile and desktop with axe, keyboard and touch");
} finally {
  await browser.close();
  await server?.close();
}
