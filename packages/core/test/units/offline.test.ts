import { webcrypto } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { createOfflineQueue } from "../../offline";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function fixture(canDeliver?: () => boolean) {
  vi.stubGlobal("crypto", webcrypto);
  const end = Date.now() + 86400000;
  const locks = { request: vi.fn(async (_name: string, cb: () => Promise<unknown>) => cb()) };
  const open = vi.fn(() => {
    throw Error("blocked");
  });
  const remove = vi.fn(() => {
    throw Error("blocked");
  });
  const browser = { onLine: false, locks, doNotTrack: "0", globalPrivacyControl: false };
  vi.stubGlobal("navigator", browser);
  vi.stubGlobal("location", new URL("https://legends.blipit.net/"));
  vi.stubGlobal("indexedDB", { open, deleteDatabase: remove });
  vi.stubGlobal("fetch", vi.fn());
  const grant = vi.fn(() => ({
    production: true as const,
    offline: true as const,
    browserId: "01a29f87-3900-7c18-a214-dc5db859a1bf",
    expiresAt: end,
  }));
  const queue = createOfflineQueue({ app: "legends", token: "phc_test", grant, canDeliver });
  return { queue, browser, open, remove, locks, grant };
}

it("ignores online traffic, unapproved names and dirty properties before persistence", async () => {
  const { locks, queue, browser } = fixture();
  await queue.flush();
  locks.request.mockClear();
  browser.onLine = true;
  queue.track("screen_viewed", { screen: "home" });
  browser.onLine = false;
  queue.track("team_saved", { how: "new", name: "private" } as never);
  queue.track("$snapshot" as never, {} as never);
  expect(locks.request).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  queue.close();
});
it.each(["globalPrivacyControl", "doNotTrack", "expired", "missing", "staging", "test", "throw"])(
  "denies %s at the boundary",
  async (reason) => {
    const { queue, browser, grant, open } = fixture();
    await queue.flush();
    open.mockClear();
    if (reason === "doNotTrack") browser.doNotTrack = "1";
    if (reason === "globalPrivacyControl") browser.globalPrivacyControl = true;
    if (reason === "expired") grant.mockReturnValue({ ...grant(), expiresAt: 1 });
    if (reason === "missing") grant.mockReturnValue({ ...grant(), browserId: "" });
    if (reason === "throw")
      grant.mockImplementation(() => {
        throw Error();
      });
    if (reason === "staging") vi.stubGlobal("location", new URL("https://staging.blipit.net/"));
    if (reason === "test") vi.stubGlobal("location", new URL("https://blipit.net/?count=test"));
    queue.track("link_clicked", { link: "dynasty" });
    await queue.flush();
    expect(open).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    queue.close();
  },
);
it("keeps storage failures off the game path and drops a closing tab's pending work", async () => {
  const { queue, open } = fixture();
  await queue.flush();
  expect(open).toHaveBeenCalled();
  queue.track("link_clicked", { link: "legends" });
  queue.close();
  await queue.flush();
  expect(fetch).not.toHaveBeenCalled();
});
it("does not read a database opened after the host withdrew permission", async () => {
  const { queue, open, grant } = fixture();
  await queue.flush();
  const wait = Promise.withResolvers<void>();
  const get = vi.fn();
  const db = { transaction: vi.fn(() => ({ objectStore: () => ({ get }) })), close: vi.fn() };
  const request = { result: db, onsuccess: () => {} };
  open.mockImplementationOnce(() => {
    wait.resolve();
    return request as never;
  });
  const attempt = queue.flush();
  await wait.promise;
  grant.mockReturnValue({ ...grant(), expiresAt: 1 });
  request.onsuccess();
  await attempt;
  expect(get).not.toHaveBeenCalled();
  expect(db.close).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
  queue.close();
});

it("preserves a current grant while unavailable but forgets expired consent", async () => {
  const ready = vi.fn(() => false);
  const { queue, browser, remove, grant } = fixture(ready);
  browser.onLine = true;
  await queue.flush();
  expect(remove).not.toHaveBeenCalled();
  grant.mockReturnValue({ ...grant(), expiresAt: 1 });
  await queue.flush();
  expect(remove).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
  queue.close();
});
