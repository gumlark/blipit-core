import "posthog-js/dist/web-vitals";
import "posthog-js/dist/web-vitals-with-attribution";
import "posthog-js/dist/dead-clicks-autocapture";
import { approvedSignals, type Diagnostics } from "./posthog-signals.js";
import { AnalyticsExtensions, SessionReplayExtensions } from "posthog-js/dist/extension-bundles";
import posthog from "posthog-js/dist/module.slim.no-external";

/** The host supplies only approved fields. Never spread a browser location into these properties. */
export type VisitEvent = {
  event: string;
  distinct_id: string;
  properties: Record<string, unknown> & { $session_id: string; $pathname: string };
};

export interface VisitSource {
  (name: string, params: object, page: string): void;
  project: { token: string; server: string };
  readonly visit: string;
  readonly tabId: string;
  readonly isTest?: boolean;
  canSend(): boolean;
  attach(capture: (event: VisitEvent) => void): void;
  follow(session: string): void;
  onForget?: () => void;
  onTabRollover?: (tabId: string) => void;
}

export interface ClientPolicy<T extends VisitSource> {
  /** Return a public URL built from a route template. */
  page(): string;
  /** Opt in only with a list of public names. */
  diagnostics?: Diagnostics;
  /** Omit this object entirely for sites without replay. */
  replay?: {
    allowed(source: T): boolean;
    maskText(text: string, element?: Element | null): string;
    maskAttribute(name: string, value: string, element?: Element): string;
  };
}

// PostHog reads the prior pathname from location, which can include real IDs.
// Only the paired exit may refer to a previous view, even after a privacy reset.
const pageProperties = (event: string, properties: Record<string, unknown>, source: VisitEvent) => {
  if (event === "$pageview") return { $pageview_id: properties.$pageview_id };
  if (event !== "$pageleave") return {};
  const values: Record<string, number> = {};
  for (const key of [
    "$prev_pageview_duration",
    "$prev_pageview_max_scroll_percentage",
    "$prev_pageview_max_content_percentage",
  ]) {
    const value = properties[key];
    if (typeof value === "number" && Number.isFinite(value)) values[key] = value;
  }
  return {
    ...values,
    $prev_pageview_id: properties.$prev_pageview_id,
    $prev_pageview_pathname: source.properties.$pathname,
  };
};

/** Create once per document. The SDK initializes on the first permitted event or explicit replay request. */
export function createPostHogClient<T extends VisitSource>({
  page,
  replay,
  diagnostics,
}: ClientPolicy<T>) {
  const signals = approvedSignals(diagnostics);
  let owner: T | undefined;
  let attached: T | undefined;
  const permitted = (source: T) => source.canSend() === true;
  const canRecord = (source: T) =>
    permitted(source) && !source.isTest && replay?.allowed(source) === true;
  // One SDK and one active document. Only the synchronous capture below can supply event details.
  // Never forward the SDK's address bar, referrer, title, device id or person updates.
  let recordingRequested = false;
  let sending: VisitEvent | undefined;
  let firstView: VisitEvent | undefined;
  let currentView: VisitEvent | undefined;

  const discardClicks = () => posthog.deadClicksAutocapture?.discardPending();
  const clearViews = () => {
    discardClicks();
    firstView = currentView = undefined;
  };

  /** Recording can arrive before the first game event, or be enabled later. */
  const ensureClient = (report: T, record = false): boolean => {
    if ((attached && attached !== report) || (posthog.__loaded && owner !== report)) return false;
    if (!permitted(report) || (record && !canRecord(report))) return false;
    if (record) recordingRequested = true;
    const sessionID = report.visit;
    const bootstrap = { distinctID: report.tabId, sessionID };
    if (posthog.__loaded) {
      if (posthog.get_distinct_id() !== report.tabId)
        posthog.reset({ resetDeviceID: true, bootstrap });
      if (record) posthog.startSessionRecording();
      return true;
    }

    clearViews();
    owner = report;
    const clicks = !report.isTest && signals.clicks;
    posthog.init(report.project.token, {
      defaults: "2026-08-30",
      api_host: report.project.server,
      ui_host: "https://us.posthog.com",
      bootstrap,
      persistence: "memory",
      person_profiles: "never",
      ip: false,
      respect_dnt: true,
      opt_out_useragent_filter: report.isTest === true,
      disable_capture_url_hashes: true,
      get_current_url: page,
      remote_config_refresh_interval_ms: 0,
      // Hosts supply coarse referrers. Never persist campaigns or share consent across subdomains.
      save_referrer: false,
      save_campaign_params: false,
      cross_subdomain_cookie: false,
      // The host drains its own eligibility-checked queue. Avoid another delayed batch.
      request_batching: false,
      // General DOM activity and raw errors stay off. Only approved dead clicks survive the filter.
      autocapture: false,
      capture_exceptions: false,
      capture_heatmaps: false,
      capture_dead_clicks: clicks ? { capture_dead_swipes: false } : false,
      mask_all_text: true,
      disable_surveys: true,
      // The router only reports settled, public route templates. We pair exits below.
      capture_pageview: false,
      capture_pageleave: false,
      capture_performance: {
        web_vitals: true,
        web_vitals_attribution:
          !report.isTest && signals.attribution ? ["INP", "LCP", "CLS"] : false,
        network_timing: false,
      },
      __extensionClasses: {
        ...SessionReplayExtensions,
        ...(clicks && { deadClicksAutocapture: AnalyticsExtensions.deadClicksAutocapture }),
        webVitalsAutocapture: AnalyticsExtensions.webVitalsAutocapture,
      },
      disable_external_dependency_loading: true,
      advanced_disable_feature_flags: true,
      advanced_disable_feature_flags_on_first_load: true,
      disable_session_recording: !record,
      enable_recording_console_log: false,
      before_send: (event) => {
        if (!event || !permitted(report)) return null;
        if (event.event === "$snapshot") {
          if (!recordingRequested || !canRecord(report)) return null;
          event.properties.$current_url = page();
          return event;
        }
        const isMetric = event.event === "$web_vitals";
        const isClick = event.event === "$dead_click";
        // A delayed observer can be the first activity after a tab expires.
        if (isMetric || isClick) void report.visit;
        const metrics = isMetric ? signals.vitals(event.properties) : null;
        const control = isClick && clicks ? signals.control(event.properties.$elements) : undefined;
        if ((isMetric && !metrics) || (isClick && !control)) return null;
        const source = isMetric ? firstView : isClick ? currentView : sending;
        if (!source || source.distinct_id !== report.tabId) return null;
        if (!isMetric && !isClick && event.event !== source.event) return null;
        const { $lib, $lib_version, $lib_custom_api_host } = event.properties;
        return {
          uuid: event.uuid,
          event: event.event,
          timestamp: event.timestamp,
          properties: {
            ...source.properties,
            ...metrics,
            ...(control && { control }),
            ...pageProperties(event.event, event.properties, source),
            token: report.project.token,
            distinct_id: source.distinct_id,
            $lib,
            $lib_version,
            $lib_custom_api_host,
          },
        };
      },
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: "*",
        maskTextFn: replay?.maskText,
        maskAttributeFn: replay?.maskAttribute,
        maskCapturedNetworkRequestFn: (request) => ({ ...request, name: page() }),
        captureCanvas: { recordCanvas: false },
        recordHeaders: false,
        recordBody: false,
        captureJsonLd: false,
      },
    });
    // SDK 1.467.6 retries a previously approved payload without another before_send.
    // Use its single-attempt dispatch path before handing it any host events. Clearing
    // the queue on forget would miss failures still in flight, and unload sends them.
    posthog._retryQueue = undefined;
    report.onTabRollover = (next) => {
      clearViews();
      if (!posthog.__loaded || !recordingRequested || !canRecord(report)) return;
      posthog.reset({ resetDeviceID: true, bootstrap: { distinctID: next, sessionID: next } });
    };
    posthog.onSessionId((next) => {
      if (recordingRequested && canRecord(report)) report.follow(next);
    });
    return true;
  };

  let requested = 0;
  const stopRecording = (): void => {
    // Cancel even an import which has not yet started the SDK.
    requested++;
    if (!recordingRequested) return;
    recordingRequested = false;
    if (!owner || !posthog.__loaded) return;
    posthog.stopSessionRecording();
    posthog.reset(true);
  };

  const capture = (item: VisitEvent) => {
    sending = item;
    try {
      return posthog.capture(
        item.event,
        { ...item.properties },
        {
          transport: "sendBeacon",
          send_instantly: true,
        },
      );
    } catch {
      // A blocked SDK must not turn a page exit into a reported application error.
      return undefined;
    } finally {
      sending = undefined;
    }
  };

  const connect = (report: T): void => {
    if (attached || (owner && owner !== report)) return;
    attached = report;
    const forget = report.onForget;
    let restoredPath: string | undefined;
    report.onForget = () => {
      clearViews();
      restoredPath = undefined;
      try {
        stopRecording();
      } finally {
        forget?.();
      }
    };
    const leave = () => {
      discardClicks();
      const view = currentView;
      currentView = undefined;
      if (!view || !permitted(report)) return;
      // Reading visit rolls the tab at 24 hours. A shorter replay session can rotate
      // in the meantime, but the exit belongs to the visit that opened this view.
      void report.visit;
      if (view.distinct_id !== report.tabId) return;
      capture({ ...view, event: "$pageleave" });
    };
    window.addEventListener("pagehide", (event) => {
      restoredPath = event.persisted ? currentView?.properties.$pathname : undefined;
      leave();
    });
    window.addEventListener("pageshow", (event) => {
      const path = restoredPath;
      restoredPath = undefined;
      if (event.persisted && path) report("$pageview", {}, path);
    });
    report.attach((item) => {
      if (!ensureClient(report)) return;
      if (item.event === "$pageview") {
        leave();
        if (capture(item)) {
          firstView ??= item;
          currentView = item;
        }
      } else capture(item);
    });
  };

  const startRecording = async (report: T): Promise<boolean> => {
    if (!canRecord(report) || (attached && attached !== report)) return false;
    const sequence = ++requested;
    await import("posthog-js/dist/posthog-recorder");
    return sequence === requested && ensureClient(report, true);
  };
  return { connect, startRecording, stopRecording };
}
