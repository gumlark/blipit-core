import { readChoice } from "./choice.js";
import { clearance } from "./clearance.js";
import { consent } from "./consent.js";
import { pageContext } from "./context.js";
import { eligibility } from "./eligibility.js";

import { filterPages } from "./routes.js";
import { forgetVisits } from "./storage.js";
import type { PageFilter, Reporter, VisitConfig, VisitEvent } from "./types.js";
import { createVisit } from "./visit.js";

export type { Answer, Reporter, VisitConfig, VisitEvent, PageFilter } from "./types.js";

const blocked: PageFilter = () => null;

const hockeyPages = new Set([
  "/",
  "/teams",
  "/teams/new",
  "/teams/:team/edit",
  "/leagues",
  "/leagues/new",
  "/leagues/:league",
  "/exhibition/new",
  "/game",
  "/game/league/:game",
  "/saves",
  "/stats",
  "/help",
  "/credits",
  "/contact",
]);
export const maskText: (text: string, element?: Element | null) => string = () => "***";
export const maskAttribute: (name: string, value: string, element?: Element) => string = () =>
  "***";
export function startVisits(win: Window, config: VisitConfig): PageFilter {
  const hosts =
    config.game === "legends"
      ? ["blipit.net", "legends.blipit.net"]
      : config.game === "benchboss"
        ? ["benchboss.blipit.net"]
        : [];
  if (
    config.enabled !== true ||
    !hosts.includes(config.host) ||
    win.location.origin !== "https://" + config.host ||
    config.project.server !== "https://e.gumlark.com" ||
    !config.project.token ||
    typeof config.pageOf !== "function"
  )
    return blocked;
  const policy = eligibility(win, config.host);
  if (!policy) return blocked;
  const { environment, isTest, mayRemember, online } = policy;
  const choices = consent(win, environment, mayRemember, config);
  let cleared = () => false;
  const profiles = config.profiles === true;
  const mayCount = () => online() && report.answer !== "off" && !choices.optedOut();
  // Asked before every event and every piece of a recording.
  const canSend = (): boolean => {
    choices.catchUp();
    // A linked ID can still join an existing profile with processing disabled.
    if (profiles && !cleared() && choices.playerId()) return false;
    return mayCount();
  };
  const pageOf = (path: string) => {
    const route = config.pageOf(path.split(/[?#]/)[0]);
    if (config.game === "benchboss" && (!route || !hockeyPages.has(route))) return;
    return route && /^\/(?:[a-z:-]+\/)*[a-z:-]*$/i.test(route) ? route : undefined;
  };
  const { about, arrival } = pageContext(win, config, environment, isTest);
  let nextFrom = arrival;
  // The SDK loads asynchronously. Keep a bounded queue and recheck the policy when it drains.
  let capture: ((event: VisitEvent) => void) | undefined;
  const pending: Parameters<Reporter>[] = [];
  const report = ((event: string, details: object, path: string) => {
    // Events can wait in the game's idle queue. Check again at the point of delivery.
    if (!canSend()) {
      // Clearance retains only one validated route, never the caller's event details.
      if (event === "$pageview" && mayCount()) report.waitForPage?.(path);
      return;
    }
    const page = pageOf(path);
    if (!page) return;
    if (!capture) {
      if (pending.length < 100) pending.push([event, details, page]);
      return;
    }
    const session = report.visit;
    const properties: VisitEvent["properties"] = {
      ...details,
      ...about,
      ...visit.details(),
      $session_id: session,
      // This tab's own ID, for the return reports: after an OK the events go out under the player's.
      tab: visit.tab(),
      $pathname: page,
      $current_url: `https://${about.$host}${page}`,
    };
    if (event === "$pageview") {
      properties.came_from = nextFrom;
      nextFrom = "game"; // Only the game opens more than one page in a load.
    }
    capture({ event, distinct_id: report.tabId, properties });
  }) as Reporter;
  report.attach = (deliver) => {
    if (capture) return;
    capture = deliver;
    canSend(); // An answer changed elsewhere is taken up before anything waiting goes out.
    for (const entry of pending.splice(0)) report(...entry);
  };
  Object.defineProperty(report, "strictReplay", { value: config.game === "benchboss" });
  report.environment = environment;
  report.isTest = isTest;
  report.canSend = canSend;

  if (profiles) {
    report.browserProfileId = () =>
      cleared() && report.answer === "yes" ? choices.playerId() : undefined;
  }
  report.project = config.project;
  const visit = createVisit(win, report, mayRemember, choices.playerId);
  choices.attach(
    report,
    () => {
      pending.length = 0;
      forgetVisits(win, mayRemember);
      try {
        report.onForget?.();
      } catch {
        /* A blocked SDK must never prevent saving the opt-out. */
      }
    },
    {
      // Events that still wait for the SDK belong to the visit that ends here.
      restart: () => {
        pending.length = 0;

        visit.restart();
      },
      answered: visit.answered,
    },
  );
  const listeners = new Set<() => void>();
  report.subscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  const changed = () => {
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        /* A UI failure cannot prevent withdrawal. */
      }
    }
  };
  const set = report.setAnswer,
    read = report.readAnswer;
  report.setAnswer = (answer) => {
    set(answer);
    changed();
  };
  report.readAnswer = () => {
    const before = report.answer;
    read();
    if (before !== report.answer) changed();
  };
  report.canRecord = () =>
    config.recording === true &&
    !!report.browserProfileId?.() &&
    (config.game === "legends" || readChoice(win)?.hockeyReplay === true);
  cleared = clearance(
    win,
    report,
    () => online() && !choices.optedOut(),
    choices.playerId,
    changed,
  );

  const wait = report.waitForPage;
  report.waitForPage = (path) => {
    const page = pageOf(path);
    if (page) wait?.(page);
  };
  visit.startVisit(mayCount);
  win.blipitReport = report;
  return isTest ? blocked : filterPages(win.location, pageOf, canSend);
}
