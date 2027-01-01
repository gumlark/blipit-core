import { ANSWER_LASTS_MS, readChoice } from "./choice.js";
import { profilesEnabled } from "./profiles.js";
import type { Reporter } from "./types.js";

const endpoint = "https://profiles.blipit.net/api/";
const pending = "blipit:profileWithdrawal";
const lifetime = 5 * 60_000;
export function clearance(
  win: Window,
  report: Reporter,
  permitted: () => boolean,
  playerId: () => string | undefined,
  changed: () => void,
) {
  let checked: { id: string; expires: number; at: number; until: number } | undefined;
  let inFlight = false;
  let again = false;
  let timer: number | undefined;
  let withdrawing = false;
  const choice = () => readChoice(win);
  const current = () => {
    if (report.answer !== "yes" || !permitted()) return;
    const value = choice();
    const id = playerId();
    if (value?.answer === "yes" && id) return { id, expires: value.at + ANSWER_LASTS_MS };
  };
  const allowed = () => {
    const value = current();
    return (
      !!checked &&
      !!value &&
      checked.id === value.id &&
      checked.expires === value.expires &&
      profilesEnabled(checked.at) &&
      Date.now() < checked.until
    );
  };
  const post = (path: string) =>
    win.fetch(endpoint + path, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: { "X-Blipit-Intent": "1" },
      signal: AbortSignal.timeout(10000),
    });
  const remember = (state: boolean) => {
    withdrawing = state;
    try {
      if (state) win.localStorage.setItem(pending, "1");
      else win.localStorage.removeItem(pending);
    } catch {
      /* memory only */
    }
  };

  // Hold only the current templated route during online admission or renewal.
  // Never replay an offline visit or a view from another consent or tab session.
  let view: { path: string; id: string; visit: string; until: number } | undefined;
  report.waitForPage = (path) => {
    const grant = current();
    if (grant && !allowed())
      view = { path, id: grant.id, visit: report.visit, until: Date.now() + 15000 };
  };
  win.addEventListener("offline", () => {
    checked = undefined;
    view = undefined;
    changed();
  });
  const notify = () => {
    const saved = view;
    view = undefined;
    if (
      saved &&
      allowed() &&
      saved.visit === report.visit &&
      saved.id === current()?.id &&
      Date.now() < saved.until
    )
      report("$pageview", {}, saved.path);
    report.onProfileChange?.();
    changed();
  };
  const refresh = async () => {
    if (inFlight) {
      again = true;
      return;
    }
    inFlight = true;
    const wasAllowed = allowed();
    win.clearTimeout(timer);
    try {
      try {
        if (win.localStorage.getItem(pending) === "1") withdrawing = true;
      } catch {
        /* Keep a memory-only withdrawal pending. */
      }
      if (!wasAllowed) checked = undefined;
      if (win.navigator.onLine === false) return;
      if (withdrawing) {
        if (choice()?.answer === "yes") remember(false);
        else {
          if ((await post("withdraw")).status === 204) remember(false);
          return;
        }
      }
      const grant = current();
      if (!grant) return;
      const matches = () => {
        const live = current();
        return live?.id === grant.id && live.expires === grant.expires && !withdrawing;
      };
      let res = await post("lease");
      if (res.status === 202 && matches()) res = await post("lease");
      if (res.status !== 200) {
        checked = undefined;

        return;
      }
      checked = undefined;
      const data = await res.json();
      const digest = await win.crypto.subtle.digest("SHA-256", new TextEncoder().encode(grant.id));
      const binding = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      if (
        !matches() ||
        data.binding !== binding ||
        data.expiresAt !== grant.expires ||
        !profilesEnabled(data.checkedAt)
      )
        return;
      checked = { ...grant, at: data.checkedAt, until: Date.now() + lifetime };
    } catch {
      checked = undefined;
    } finally {
      inFlight = false;
      if (again) {
        again = false;
        void refresh();
      } else if ((report.answer === "yes" || withdrawing) && win.navigator.onLine !== false)
        timer = win.setTimeout(() => void refresh(), checked ? lifetime - 60000 : 60000);
      // A view can arrive while a renewal reads and verifies its response.
      // Settle it even on true → true, and discard it on false → false.
      if (view || wasAllowed !== allowed()) notify();
    }
  };
  // The other address shares our cookie but not our local withdrawal flag.
  // A visit may already have picked up its refusal before the online listener.
  let previous = report.answer;
  let previousShared = choice()?.answer;
  const update = () => {
    if (
      (previous === "yes" || checked || previousShared === "yes") &&
      (report.answer === "no" || report.answer === "off")
    ) {
      view = undefined;
      checked = undefined;
      remember(true);
    }
    previous = report.answer;
    previousShared = choice()?.answer;
    void refresh();
  };
  const set = report.setAnswer;
  report.setAnswer = (answer) => {
    view = undefined;
    set(answer);
    update();
  };
  const read = report.readAnswer;
  const reconcile = () => {
    read();
    update();
  };
  report.readAnswer = reconcile;
  win.addEventListener("online", reconcile);
  win.addEventListener("pageshow", reconcile);
  win.document.addEventListener("visibilitychange", () => {
    if (!win.document.hidden) reconcile();
  });
  win.addEventListener("focus", reconcile);
  win.addEventListener("storage", (e) => {
    if (
      !e.key ||
      e.key === pending ||
      e.key === "blipit:choiceShared" ||
      e.key === "blipit:countingOff" ||
      e.key === "blipit:recordingAnswer"
    )
      reconcile();
  });
  update();
  return allowed;
}
