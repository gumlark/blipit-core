import { createHash, webcrypto } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import {
  startVisits,
  maskText,
  maskAttribute,
  type VisitConfig,
  type VisitEvent,
} from "../../visits/index";
import { hockeySnapshots } from "../../replay-privacy";
const host = "benchboss.blipit.net";
const config: VisitConfig = {
  game: "benchboss",
  enabled: true,
  host,
  project: { token: "synthetic", server: "https://e.gumlark.com" },
  pageOf: (path) => path,
};
function fixture(origin = "https://" + host) {
  const storage = () => {
    const values = new Map();
    return {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k),
    };
  };
  const cookies = new Map();
  const document = Object.assign(new EventTarget(), { referrer: "" });
  Object.defineProperty(document, "cookie", {
    get: () => [...cookies].map(([k, v]) => k + "=" + v).join("; "),
    set: (line: string) => {
      const [k, v] = line.split(";")[0].split("=");
      if (line.includes("Max-Age=0;")) cookies.delete(k);
      else cookies.set(k, v);
    },
  });
  const win = Object.assign(new EventTarget(), {
    document,
    location: new URL(origin),
    navigator: { userAgent: "Synthetic", onLine: true },
    performance: { getEntriesByType: () => [] },
    matchMedia: () => ({ matches: false }),
    localStorage: storage(),
    sessionStorage: storage(),
    fetch: vi.fn(async () => new Response(null, { status: 403 })),
    setTimeout: vi.fn(),
    clearTimeout: vi.fn(),
  }) as unknown as Window;
  return { win, cookies };
}
it("requires explicit opt-in to install, HTTPS production and an eligible tab", () => {
  for (const url of [
    "https://staging.benchboss.blipit.net",
    "https://dynasty.blipit.net",
    "https://branch.vercel.app",
    "http://" + host,
    "https://" + host + "?count=test",
    "https://" + host + "?count=off",
  ]) {
    const { win } = fixture(url);
    const filter = startVisits(win, { ...config, host: win.location.host });
    expect(filter({ type: "pageview", url: "/" })).toBeNull();
    expect(win.blipitReport).toBeUndefined();
    win.location.search = "";
    if (url.includes("?")) {
      startVisits(win, config);
      expect(win.blipitReport).toBeUndefined();
    }
  }
  for (const flag of [
    { globalPrivacyControl: true },
    { doNotTrack: "1" },
    { webdriver: true },
    { userAgent: "Spider" },
  ]) {
    const { win } = fixture();
    Object.assign(win.navigator, flag);
    startVisits(win, config);
    expect(win.blipitReport).toBeUndefined();
  }
  const { win } = fixture();
  startVisits(win, { ...config, enabled: false });
  expect(win.blipitReport).toBeUndefined();
});
it("uses templates only, counts without replay and rechecks opt-out and privacy", () => {
  const { win } = fixture();
  const filter = startVisits(win, config);
  const report = win.blipitReport!;
  const send = vi.fn();
  report.attach(send);
  report.setAnswer("no");
  report("$pageview", {}, "/teams?secret#secret");
  expect(send.mock.calls[0][0].properties).toMatchObject({
    app: "benchboss",
    environment: "production",
    sport: "hockey",
    $pathname: "/teams",
  });
  expect(JSON.stringify(send.mock.calls)).not.toContain("secret");
  expect(filter({ type: "pageview", url: "/teams/private" })).toBeNull();
  expect(filter({ type: "pageview", url: "/teams?private" })).toEqual({
    type: "pageview",
    url: "https://" + host + "/teams",
  });
  expect(report.canRecord()).toBe(false);
  Object.assign(win.navigator, { globalPrivacyControl: true });
  expect(report.canSend()).toBe(false);
  Object.assign(win.navigator, { globalPrivacyControl: false });
  report.setAnswer("off");
  report("$pageview", {}, "/");
  expect(send).toHaveBeenCalledTimes(1);
  expect(win.fetch).not.toHaveBeenCalled();
});
it("does not promote a previous shared OK or extend its deadline, and a failed lease stays blocked", async () => {
  const { win, cookies } = fixture();
  const old = {
    a: "yes",
    at: Math.floor(Date.now() / 86400000) * 86400000 - 86400000,
    revision: 5,
    offline: 1,
  };
  cookies.set("blipit_player", encodeURIComponent(JSON.stringify(old)));
  startVisits(win, { ...config, profiles: true, recording: true });
  const report = win.blipitReport!;
  expect(report.answer).toBeUndefined();
  expect(win.fetch).not.toHaveBeenCalled();
  const visit = report.visit;
  report.setAnswer("yes");
  expect(report.visit).not.toBe(visit);
  expect(JSON.parse(decodeURIComponent(cookies.get("blipit_player")))).toEqual({
    ...old,
    hockey: 1,
    hockeyReplay: 1,
  });
  await Promise.resolve();
  expect(win.fetch).toHaveBeenCalledTimes(1);
  expect(report.canSend()).toBe(false);
  expect(report.canRecord()).toBe(false);
  expect(report.browserProfileId?.()).toBeUndefined();
  report.setAnswer("off");
  expect(cookies.has("blipit_id")).toBe(false);
});
it("rebuilds replay records without raw text, classes, CSS, SVG, URLs, plugins or input", () => {
  const secret = "private";
  expect(maskAttribute("style", secret)).toBe("***");
  expect(maskText(secret)).toBe("***");
  const result = hockeySnapshots([
    { type: 4, timestamp: 1, data: { href: secret, width: 320, height: 600 } },
    {
      type: 2,
      timestamp: 2,
      data: {
        node: {
          type: 0,
          childNodes: [
            {
              type: 2,
              tagName: secret,
              attributes: { class: secret, id: secret, style: secret, href: secret },
              childNodes: [{ type: 3, textContent: secret }],
            },
          ],
        },
      },
    },
    { type: 3, timestamp: 3, data: { source: 5, id: 1, text: secret } },
    { type: 5, timestamp: 4, data: { href: secret } },
    { type: 3, timestamp: 5, data: { source: 8, rules: secret } },
  ]);
  expect(result).toHaveLength(3);
  expect(JSON.stringify(result)).not.toContain(secret);
  expect(hockeySnapshots([{ type: 2, timestamp: 1, data: { node: "opaque" } }])).toEqual([]);
});

it("does not enable replay after a profile-only choice or enable Legends offline storage", () => {
  const { win, cookies } = fixture();
  startVisits(win, { ...config, profiles: true });
  win.blipitReport!.setAnswer("yes");
  const stored = JSON.parse(decodeURIComponent(cookies.get("blipit_player")));
  expect(stored.hockey).toBe(1);
  expect(stored.hockeyReplay).toBeUndefined();
  expect(stored.revision).toBe(1);
  expect(stored.offline).toBeUndefined();
  expect(win.blipitReport!.canRecord()).toBe(false);
});
it("honors an offline withdrawal observed before reconnect without enabling profiles", () => {
  const { win, cookies } = fixture();
  cookies.set(
    "blipit_player",
    encodeURIComponent(JSON.stringify({ a: "yes", at: Date.now() - 5 })),
  );
  startVisits(win, config);
  Object.assign(win.navigator, { onLine: false });
  cookies.set("blipit_player", encodeURIComponent(JSON.stringify({ a: "off" })));
  win.blipitReport!.readAnswer();
  expect(win.localStorage.getItem("blipit:profileWithdrawal")).toBe("1");
  expect(win.fetch).not.toHaveBeenCalled();
  Object.assign(win.navigator, { onLine: true });
  win.dispatchEvent(new Event("online"));
  expect(win.fetch).toHaveBeenCalledWith(
    "https://profiles.blipit.net/api/withdraw",
    expect.objectContaining({ credentials: "include", referrerPolicy: "no-referrer" }),
  );
  expect(win.blipitReport!.canSend()).toBe(false);
});

afterEach(() => vi.restoreAllMocks());

function receipt(cookies: Map<string, string>) {
  return {
    checkedAt: Date.now() - 500,
    expiresAt: JSON.parse(decodeURIComponent(cookies.get("blipit_player")!)).at + 365 * 86400000,
    binding: createHash("sha256").update(cookies.get("blipit_id")!).digest("hex"),
  };
}

it("drops a pending view on denial even if a later check succeeds", async () => {
  const { win, cookies } = fixture();
  Object.assign(win, { crypto: webcrypto });
  startVisits(win, { ...config, profiles: true });
  const report = win.blipitReport!;
  const send = vi.fn<(event: VisitEvent) => void>();
  report.attach(send);
  report.setAnswer("yes");
  report("$pageview", {}, "/teams");
  await vi.waitFor(() => expect(win.setTimeout).toHaveBeenCalled());
  expect(report.canSend()).toBe(false);
  vi.mocked(win.fetch).mockResolvedValueOnce(Response.json(receipt(cookies)));
  win.dispatchEvent(new Event("focus"));
  await vi.waitFor(() => expect(report.canSend()).toBe(true));
  expect(send).not.toHaveBeenCalled();
});

it.each(["allowed", "withdrawn", "stale", "mismatch", "unreadable"] as const)(
  "settles a pending page once when profile renewal is %s",
  async (outcome) => {
    const { win, cookies } = fixture();
    Object.assign(win, { crypto: webcrypto });
    const fetch = vi.mocked(win.fetch);
    fetch.mockImplementationOnce(async () => Response.json(receipt(cookies)));
    startVisits(win, { ...config, profiles: true, recording: true });
    const report = win.blipitReport!;
    const send = vi.fn<(event: VisitEvent) => void>();
    report.attach(send);
    report.setAnswer("yes");
    await vi.waitFor(() => expect(report.canRecord()).toBe(true));

    const data = receipt(cookies);
    if (outcome === "stale") data.checkedAt -= 48 * 60 * 60 * 1000;
    if (outcome === "mismatch") data.binding = "not-this-player";
    const response = Response.json(data);
    const body = Promise.withResolvers<typeof data>();
    const read = vi.spyOn(response, "json").mockReturnValue(body.promise);
    fetch.mockResolvedValueOnce(response);
    const scheduled = vi.mocked(win.setTimeout);
    scheduled.mockClear();
    win.dispatchEvent(new Event("focus"));
    await vi.waitFor(() => expect(read).toHaveBeenCalledOnce());
    expect(report.canSend()).toBe(false);
    report("$pageview", {}, "/teams");
    report("$pageview", { private: "discard" }, "/exhibition/new?private");
    expect(send).not.toHaveBeenCalled();

    if (outcome === "withdrawn") report.setAnswer("off");
    if (outcome === "unreadable") body.reject(new Error("invalid receipt"));
    else body.resolve(data);
    await vi.waitFor(() => expect(scheduled).toHaveBeenCalled());
    expect(report.canSend()).toBe(outcome === "allowed");
    expect(report.canRecord()).toBe(outcome === "allowed");
    expect(send).toHaveBeenCalledTimes(outcome === "allowed" ? 1 : 0);
    if (outcome === "allowed") {
      expect(send.mock.calls[0][0].properties.$pathname).toBe("/exhibition/new");
      expect(JSON.stringify(send.mock.calls)).not.toContain("private");
    }
  },
);
