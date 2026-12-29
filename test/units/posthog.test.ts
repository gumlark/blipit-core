import { beforeEach, expect, it, vi } from "vitest";
import {
  createPostHogClient,
  type VisitSource,
  type VisitEvent,
} from "../../packages/core/posthog";

const sdk = vi.hoisted(() => ({
  __loaded: false,
  init: vi.fn(),
  capture: vi.fn(),
  startSessionRecording: vi.fn(),
  stopSessionRecording: vi.fn(),
  reset: vi.fn(),
  get_distinct_id: () => "tab",
  onSessionId: vi.fn(),
}));
vi.mock("posthog-js/dist/module.slim.no-external", () => ({ default: sdk }));
vi.mock("posthog-js/dist/web-vitals", () => ({}));
vi.mock("posthog-js/dist/posthog-recorder", () => ({}));
vi.mock("posthog-js/dist/extension-bundles", () => ({
  AnalyticsExtensions: {},
  SessionReplayExtensions: {},
}));

beforeEach(() => {
  vi.clearAllMocks();
  sdk.__loaded = false;
  sdk.init.mockImplementation(() => {
    sdk.__loaded = true;
  });
  sdk.capture.mockImplementation((event, properties) =>
    sdk.init.mock.calls[0][1].before_send({
      event,
      properties: {
        ...properties,
        $current_url: "private",
        $device_id: "private",
        $lib_custom_api_host: "https://proxy.test",
      },
    }),
  );
});

function fixture() {
  const permitted = vi.fn(() => true);
  const allowed = vi.fn(() => false);
  const client = createPostHogClient({
    page: () => "https://game.test/play",
    replay: { allowed, maskText: () => "*", maskAttribute: () => "*" },
  });
  let deliver: (event: VisitEvent) => void;
  const source: VisitSource = Object.assign(
    (event: string, _: object, path: string) =>
      deliver({
        event,
        distinct_id: "tab",
        properties: {
          $pathname: path,
          $session_id: "session",
          $current_url: "https://game.test" + path,
        },
      }),
    {
      project: { token: "phc_test", server: "https://proxy.test" },
      visit: "session",
      tabId: "tab",
      attach: vi.fn((hook: typeof deliver) => {
        deliver = hook;
      }),
      canSend: permitted,
      follow: vi.fn(),
    },
  );
  client.connect(source);
  return { source, client, allowed, permitted };
}

it("pairs views and exits on one memory-only sender and drops stale measurements", async () => {
  const { source, client, permitted } = fixture();
  client.connect(source);
  expect(source.attach).toHaveBeenCalledTimes(1);
  permitted.mockReturnValue(false);
  source("$pageview", {}, "/ignored");
  expect(sdk.init).not.toHaveBeenCalled();
  permitted.mockReturnValue(true);
  source("$pageview", {}, "/home");
  source("$pageview", {}, "/play");
  expect(sdk.init).toHaveBeenCalledExactlyOnceWith(
    "phc_test",
    expect.objectContaining({
      api_host: "https://proxy.test",
      persistence: "memory",
      disable_session_recording: true,
      person_profiles: "never",
      capture_pageview: false,
      capture_pageleave: false,
      autocapture: false,
      capture_dead_clicks: false,
      capture_performance: {
        web_vitals: true,
        web_vitals_attribution: false,
        network_timing: false,
      },
    }),
  );
  expect(sdk.capture.mock.calls.map(([name]) => name)).toEqual([
    "$pageview",
    "$pageleave",
    "$pageview",
  ]);
  const exit = sdk.capture.mock.results[1].value;
  expect(exit.properties.$prev_pageview_pathname).toBe("/home");
  expect(JSON.stringify(exit)).not.toContain("private");
  const filter = sdk.init.mock.calls[0][1].before_send;
  expect(
    filter({ event: "$dead_click", properties: { $elements: [{ "attr__data-testid": "play" }] } }),
  ).toBeNull();
  const metric = {
    event: "$web_vitals",
    properties: { $web_vitals_CLS_value: 0, $web_vitals_CLS_event: { target: "private" } },
  };
  expect(filter(metric).properties.$web_vitals_CLS_value).toBe(0);
  expect(JSON.stringify(filter(metric))).not.toContain("private");
  expect(filter({ event: "$snapshot", properties: {} })).toBeNull();
  expect(await client.startRecording(source)).toBe(false);
  source.onForget?.();
  expect(filter(metric)).toBeNull();
});

it("rechecks permission after loading replay and never starts a second client", async () => {
  const { source, client, allowed, permitted } = fixture();
  source("started", {}, "/play");
  allowed.mockReturnValue(true);
  const pending = client.startRecording(source);
  client.stopRecording();
  expect(await pending).toBe(false);
  expect(sdk.startSessionRecording).not.toHaveBeenCalled();
  expect(await client.startRecording(source)).toBe(true);
  expect(sdk.startSessionRecording).toHaveBeenCalledTimes(1);
  expect(sdk.init).toHaveBeenCalledTimes(1);
  const filter = sdk.init.mock.calls[0][1].before_send;
  const shot = { event: "$snapshot", properties: {} };
  expect(filter(shot).properties.$current_url).toBe("https://game.test/play");
  permitted.mockReturnValue(false);
  expect(filter(shot)).toBeNull();
  client.stopRecording();
  permitted.mockReturnValue(true);
  expect(filter(shot)).toBeNull();
});

it("forgets pending recorder imports even when permission returns before they resolve", async () => {
  const { source, client, allowed, permitted } = fixture();
  allowed.mockReturnValue(true);
  const pending = client.startRecording(source);
  permitted.mockReturnValue(false);
  source.onForget?.();
  permitted.mockReturnValue(true);
  expect(await pending).toBe(false);
  expect(sdk.init).not.toHaveBeenCalled();
  expect(sdk.startSessionRecording).not.toHaveBeenCalled();
  expect(await client.startRecording(source)).toBe(true);
  expect(sdk.init).toHaveBeenCalledTimes(1);
});
