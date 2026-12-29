import { afterEach, expect, it, vi } from "vitest";
import type { VisitEvent, VisitSource } from "../../packages/core/posthog";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("drops failed Web Vitals even if the response arrives after opt-out", async () => {
  const beacon = vi.fn(() => true);
  const failures: Array<() => void> = [];
  const fetch = vi.fn(async (url: string) => {
    if (!new URL(url).pathname.startsWith("/e/")) return new Response("{}");
    return new Promise<Response>((resolve) => {
      failures.push(() => resolve(new Response("{}", { status: 503 })));
    });
  });
  vi.stubGlobal("navigator", {
    userAgent: "Mozilla/5.0 (Macintosh) Chrome/143.0",
    language: "en",
    sendBeacon: beacon,
  });
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("XMLHttpRequest", undefined);
  const { createPostHogClient } = await import("../../packages/core/posthog");
  const { default: sdk } = await import("posthog-js/dist/module.slim.no-external");
  const page = () => "https://game.test/play";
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
  createPostHogClient({ page }).connect(source);
  deliver!({
    event: "$pageview",
    distinct_id: id,
    properties: { $session_id: id, $pathname: "/play" },
  });
  expect(beacon).toHaveBeenCalledTimes(1);
  const failed = vi.fn();
  sdk.set_config({ on_request_error: failed });
  const metric = () =>
    sdk.capture("$web_vitals", { $web_vitals_LCP_value: 28 }, { transport: "fetch" });
  metric();
  metric();
  await vi.waitFor(() => expect(failures).toHaveLength(2));
  failures[0]();
  await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(1));
  allowed = false;
  source.onForget!();
  failures[1]();
  await vi.waitFor(() => expect(failed).toHaveBeenCalledTimes(2));

  // A retry queue flushes failed requests as beacons on unload, even before its timer.
  const attempts = fetch.mock.calls.length;
  window.dispatchEvent(new Event("pagehide"));
  expect(beacon).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledTimes(attempts);
  expect(sdk._retryQueue?.length ?? 0).toBe(0);
});
