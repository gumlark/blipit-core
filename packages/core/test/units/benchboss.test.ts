import { Blob as NodeBlob } from "node:buffer";
import { gunzipSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import type { VisitEvent, VisitSource } from "../../posthog";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps Bench Boss counts anonymous and separate from Legends", async () => {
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
  let allowed = false;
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

  const client = createPostHogClient({ page: () => "https://benchboss.blipit.net/" });
  client.connect(source);
  const props = {
    $session_id: first,
    $pathname: "/",
    app: "benchboss",
    sport: "hockey",
    environment: "production",
  };
  const send = () => deliver({ event: "screen_viewed", distinct_id: first, properties: props });
  send();
  expect(beacon).not.toHaveBeenCalled();
  allowed = true;
  send();
  expect(sdk.config.person_profiles).toBe("never");
  expect(await client.startRecording(source)).toBe(false);
  allowed = false;
  source.onForget?.();
  send();
  expect(beacon).toHaveBeenCalledTimes(1);
  const [url, body] = beacon.mock.calls[0];
  expect(new URL(url).origin).toBe("https://proxy.test");
  const bytes = Buffer.from(await body.arrayBuffer());
  const text = (bytes[0] === 31 ? gunzipSync(bytes) : bytes).toString();
  const encoded = text.startsWith("data=") ? new URLSearchParams(text).get("data")! : text;
  const json = /^[[{]/.test(encoded) ? encoded : Buffer.from(encoded, "base64").toString();
  const item = JSON.parse(json);
  const events = Array.isArray(item) ? item : (item.batch ?? [item]);
  expect(events).toHaveLength(1);

  expect(events[0].event).toBe("screen_viewed");
  expect(events[0].properties).toMatchObject({ ...props, $process_person_profile: false });
  expect(events[0].$set).toBeUndefined();
  expect(events[0].$set_once).toBeUndefined();
});
