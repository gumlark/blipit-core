import { Blob as NodeBlob } from "node:buffer";
import { gunzipSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import type { VisitEvent, VisitSource } from "../../posthog";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("processes only a separately approved browser ID without merging visits or forwarding person fields", async () => {
  const beacon = vi.fn<(url: string, body: Blob) => boolean>(() => true);
  vi.stubGlobal("Blob", NodeBlob);
  vi.stubGlobal("navigator", {
    userAgent: "Mozilla/5.0 (Macintosh) Chrome/143.0",
    language: "en",
    sendBeacon: beacon,
  });
  vi.stubGlobal("XMLHttpRequest", undefined);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("{}")),
  );
  const { createPostHogClient } = await import("../../posthog");
  const { default: sdk } = await import("posthog-js/dist/module.slim.no-external");
  const first = "01a29f87-3900-7c18-a214-dc5db859a1be";
  const browser = "01a29f87-3900-7c18-a214-dc5db859a1bf";
  const fresh = "01a29f87-3900-7c18-a214-dc5db859a1bd";
  let current = first;
  let approved: string | undefined;
  let allowed = true;
  let deliver!: (event: VisitEvent) => void;
  const source: VisitSource = Object.assign(vi.fn(), {
    visit: first,
    tabId: first,
    project: { token: "phc_test", server: "https://proxy.test" },
    follow: vi.fn(),
    attach: (send: typeof deliver) => {
      deliver = send;
    },
    canSend: () => allowed,
  });
  Object.defineProperty(source, "tabId", { get: () => current });
  const client = createPostHogClient({
    page: () => "https://game.test/play",
    browserProfileId: () => approved,
    replay: { allowed: () => true, maskText: () => "*", maskAttribute: () => "*" },
  });
  client.connect(source);
  const send = (name = "played", extra = {}) =>
    deliver({
      event: name,
      distinct_id: current,
      properties: {
        $session_id: source.visit,
        $pathname: "/play",
        $process_person_profile: true,
        ...extra,
      },
    });
  approved = first;
  send();
  expect(sdk.config.person_profiles).toBe("never");
  current = browser;
  Object.assign(source, { visit: fresh });
  approved = browser;
  send();
  expect(sdk.config.person_profiles).toBe("always");
  expect(sdk.get_distinct_id()).toBe(browser);
  send("$identify");
  send("played", { $set_once: { secret: true } });
  expect(beacon).toHaveBeenCalledTimes(2);
  const filter = sdk.config.before_send as (event: object) => object | null;
  expect(await client.startRecording(source)).toBe(true);
  const snapshot = {
    event: "$snapshot",
    properties: { distinct_id: browser },
    $set: {},
    $set_once: {},
  };
  expect(Object.keys(filter(snapshot)!)).toEqual(["event", "properties"]);
  // Exercise the actual SDK hook with synthetic rrweb metadata and a private DOM mutation.
  Object.defineProperty(source, "strictReplay", { value: true });
  const filtered = filter({
    event: "$snapshot",
    properties: {
      distinct_id: browser,
      $referrer: "private",
      $snapshot_data: [
        { type: 4, timestamp: 1, data: { href: "https://private/", width: 320, height: 568 } },
        {
          type: 3,
          timestamp: 2,
          data: { source: 0, attributes: [{ id: 1, attributes: { style: "private" } }] },
        },
        { type: 5, timestamp: 3, data: { tag: "$url_changed", payload: { href: "private" } } },
      ],
    },
  });
  expect(filtered).toMatchObject({
    properties: {
      app: "benchboss",
      sport: "hockey",
      $current_url: "https://benchboss.blipit.net/",
      $process_person_profile: false,
    },
  });
  expect(JSON.stringify(filtered)).not.toContain("private");
  expect(filter({ event: "$snapshot", properties: { distinct_id: browser } })).toBeNull();
  approved = undefined;
  expect(filter(snapshot)).toBeNull();
  send();
  expect(beacon).toHaveBeenCalledTimes(2);
  client.stopRecording();
  current = fresh;
  send();
  expect(sdk.config.person_profiles).toBe("never");
  allowed = false;
  source.onForget!();
  send();
  window.dispatchEvent(new Event("pagehide"));
  expect(beacon).toHaveBeenCalledTimes(3);
  for (const [index, [url, body]] of beacon.mock.calls.entries()) {
    expect(new URL(url).origin).toBe("https://proxy.test");
    const bytes = Buffer.from(await body.arrayBuffer());
    const text = (bytes[0] === 31 ? gunzipSync(bytes) : bytes).toString();
    const encoded = text.startsWith("data=") ? new URLSearchParams(text).get("data")! : text;
    const json = /^[[{]/.test(encoded) ? encoded : Buffer.from(encoded, "base64").toString();
    const item = JSON.parse(json);
    const events = Array.isArray(item) ? item : (item.batch ?? [item]);
    expect(events).toHaveLength(1);
    expect(events[0].event).toBe("played");
    expect(events[0].properties).toMatchObject({
      distinct_id: [first, browser, fresh][index],
      $process_person_profile: index === 1,
    });
    expect(json).not.toMatch(/\$(set|unset|alias|anon_distinct_id|device_id|groups)/);
    if (index === 1) expect(json).not.toContain(first);
  }
});
