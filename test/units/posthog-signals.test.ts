import { afterEach, expect, it, vi } from "vitest";
import type { VisitEvent, VisitSource } from "../../packages/core/posthog";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

it("sends only named controls and component names through the installed SDK", async () => {
  const beacon = vi.fn(() => true);
  vi.stubGlobal("navigator", {
    userAgent: "Mozilla/5.0 (Macintosh) Chrome/143.0",
    language: "en",
    sendBeacon: beacon,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}")),
  );
  vi.stubGlobal("XMLHttpRequest", undefined);
  const button = document.createElement("button");
  button.dataset.testid = "play";
  const icon = document.createElement("span");
  icon.textContent = "private";
  button.append(icon);
  document.body.append(button);
  const { createPostHogClient } = await import("../../packages/core/posthog");
  const { default: sdk } = await import("posthog-js/dist/module.slim.no-external");
  const id = "01a29f87-3900-7c18-a214-dc5db859a1be";
  let allowed = true;
  let deliver: (event: VisitEvent) => void;
  const source: VisitSource = Object.assign(vi.fn(), {
    visit: id,
    tabId: id,
    project: { token: "phc_test", server: "https://proxy.test" },
    follow: vi.fn(),
    attach: (send: typeof deliver) => {
      deliver = send;
    },
    canSend: () => allowed,
  });
  createPostHogClient({
    page: () => "https://game.test/play",
    diagnostics: { controls: ["play"], components: ["menu", "panel"] },
  }).connect(source);
  const view = (path: string) =>
    deliver({
      event: "$pageview",
      distinct_id: id,
      properties: { $session_id: id, $pathname: path },
    });
  view("/play");
  expect(sdk.config.autocapture).toBe(false);
  expect(sdk.config.capture_dead_clicks).toMatchObject({ capture_dead_swipes: false });
  expect(sdk.deadClicksAutocapture?.lazyLoadedDeadClicksAutocapture).toBeTruthy();
  expect(sdk.config.capture_performance).toMatchObject({
    web_vitals_attribution: ["INP", "LCP", "CLS"],
  });
  const metric = () =>
    sdk.capture(
      "$web_vitals",
      {
        $web_vitals_INP_value: 79,
        $web_vitals_INP_event: {
          attribution: { interactionTarget: "#menu>button.private", url: "private" },
        },
        $web_vitals_LCP_value: 1200,
        $web_vitals_LCP_event: { attribution: { target: "#panel", url: "private" } },
        $web_vitals_CLS_value: 0,
        $web_vitals_CLS_event: { attribution: { largestShiftTarget: "#panel-private" } },
        $current_url: "private",
      },
      { transport: "sendBeacon" },
    );
  const result = metric();
  expect(result?.properties).toMatchObject({
    inp_component: "menu",
    lcp_component: "panel",
    $web_vitals_CLS_value: 0,
  });
  expect(result?.properties).not.toHaveProperty("cls_component");
  expect(JSON.stringify(result)).not.toContain("private");
  const click = (name: string) =>
    sdk.capture(
      "$dead_click",
      {
        $elements: [
          { tag_name: "span", $el_text: "private" },
          { tag_name: "button", "attr__data-testid": name, attr__title: "private" },
        ],
        $elements_chain: "private",
        $current_url: "private",
        $dead_click_scroll_delay_ms: 20,
      },
      { transport: "sendBeacon" },
    );
  expect(click("play-private")).toBeFalsy();
  view("/next");
  const event = click("play");
  expect(event?.properties).toMatchObject({ control: "play", $pathname: "/next" });
  expect(event?.properties).not.toHaveProperty("$elements");
  expect(event?.properties).not.toHaveProperty("$dead_click_scroll_delay_ms");
  expect(JSON.stringify(event)).not.toContain("private");
  // The detector suppresses clicks if a DOM mutation coincides with them.
  vi.useFakeTimers();
  await vi.advanceTimersByTimeAsync(1000);
  const capture = vi.spyOn(sdk, "capture");
  icon.click();
  await vi.advanceTimersByTimeAsync(5000);
  const index = capture.mock.calls.findIndex(([name]) => name === "$dead_click");
  expect(index).toBeGreaterThanOrEqual(0);
  const detected = capture.mock.results[index].value;
  expect(detected.properties.control).toBe("play");
  expect(JSON.stringify(detected)).not.toContain("private");
  icon.click();
  allowed = false;
  source.onForget!();
  const before = beacon.mock.calls.length;
  expect(click("play")).toBeFalsy();
  expect(metric()).toBeFalsy();
  allowed = true;
  expect(click("play")).toBeFalsy();
  await vi.advanceTimersByTimeAsync(5000);
  expect(capture.mock.calls.filter(([name]) => name === "$dead_click")).toHaveLength(3);
  expect(beacon).toHaveBeenCalledTimes(before);
});
