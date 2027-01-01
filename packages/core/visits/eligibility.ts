import { forgetId } from "./choice.js";
import { forgetVisits } from "./storage.js";
import type { Reporter } from "./types.js";
export function site(HOST: string): Reporter["environment"] {
  return HOST === "benchboss.blipit.net" || HOST === "blipit.net" || HOST === "legends.blipit.net"
    ? "production"
    : HOST === "staging.blipit.net" || HOST === "staging.legends.blipit.net"
      ? "staging"
      : "preview";
}
export function eligibility(win: Window, HOST: string) {
  const environment = site(HOST);
  const { location } = win;
  const navigator = win.navigator as Navigator & { globalPrivacyControl?: boolean };
  const COUNT_KEY = "blipit:count";
  const address = new URLSearchParams(location.search);
  /** What ?count=off or ?count=test asked for. It holds in this tab until the tab is closed. */
  const askedCount = () => {
    const asked = ["off", "test"].find((word) => word === address.get("count"));
    try {
      if (asked) win.sessionStorage.setItem(COUNT_KEY, asked);
      return win.sessionStorage.getItem(COUNT_KEY);
    } catch {
      return "off";
    }
  };
  const count = askedCount();
  const isTest = false;
  const mayRemember = true;
  if (
    environment !== "production" ||
    count ||
    navigator.webdriver ||
    /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)
  )
    return;
  const asksForPrivacy = () =>
    navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  if (asksForPrivacy()) {
    if (mayRemember) {
      forgetId(win);
    }
    return forgetVisits(win, mayRemember);
  }

  return {
    environment,
    isTest,
    asksForPrivacy,
    mayRemember,
    online: () => navigator.onLine !== false && !asksForPrivacy(),
  };
}
