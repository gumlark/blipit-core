import { test } from "node:test";
import assert from "node:assert/strict";
import { createAnalytics, isSharedEvent } from "@gumlark/blipit-core/analytics";

const games = { manager: "on", view: "classic", engine: "new" };
const season = { teams: 16, games: 162 };
const events = {
  screen_viewed: { screen: "home" },
  link_clicked: { link: "dynasty" },
  game_started: games,
  game_finished: { ...games, continued: "no" },
  league_started: { ...season, managed: "no", how: "generated" },
  league_finished: season,
  team_saved: { how: "edit" },
};
for (const app of ["root", "legends", "dynasty", "benchboss"])
  test(app + " forwards only supported events, copying its payload", () => {
    const sent = [];
    const track = createAnalytics({
      app,
      enabled: () => true,
      send: (event) => {
        sent.push(event);
      },
    });
    for (const [name, details] of Object.entries(events)) track(name, details);
    const expected = Object.entries(events).slice(0, app === "root" ? 2 : undefined);
    assert.deepEqual(
      sent,
      expected.map(([name, details]) => ({ app, name, details })),
    );
    for (const event of sent) assert.notEqual(event.details, events[event.name]);
    if (app === "root") {
      track("screen_viewed", { screen: "game" });
      assert.equal(sent.length, 2);
    }
  });
test("always requires an active adapter and checks the latest decision", async () => {
  let count = 0;
  const send = () => {
    count++;
  };
  const props = { app: "legends", send };
  const fire = (hook) => hook("team_saved", events.team_saved);
  for (const config of [
    props,
    { ...props, app: "unknown", enabled: () => true },
    { ...props, enabled: () => 1 },
    {
      ...props,
      enabled: () => {
        throw Error();
      },
    },
    { app: "legends", enabled: () => true },
  ])
    fire(createAnalytics(config));
  assert.equal(count, 0);
  let allowed = true;
  const hook = createAnalytics({ ...props, enabled: () => allowed });
  fire(hook);
  allowed = false;
  fire(hook);
  assert.equal(count, 1);
  for (const fail of [
    () => {
      throw Error();
    },
    async () => {
      throw Error();
    },
  ])
    fire(createAnalytics({ ...props, enabled: () => true, send: fail }));
  await Promise.resolve();
});
test("rejects private fields, malformed codes, unbounded counts and prototype keys", () => {
  const sent = [];
  const track = createAnalytics({
    app: "dynasty",
    enabled: () => true,
    send: (e) => {
      sent.push(e);
    },
  });
  for (const name of ["toString", "__proto__", "player_name", null, 42]) {
    assert.equal(isSharedEvent(name), false);
    track(name, {});
  }
  for (const link of ["Sam", "https://blipit.net", "LEGENDS", {}, [], undefined])
    track("link_clicked", { link });
  for (const payload of [
    null,
    [],
    Object.create(games),
    { ...games, seed: "abcd" },
    { ...games, player: "sam" },
    { ...games, toJSON: () => ({}) },
    { ...games, engine: "unlisted" },
    {
      ...games,
      get manager() {
        throw Error();
      },
    },
  ])
    track("game_started", payload);
  for (const games of [0, -1, NaN, Infinity, 4.5, 1001, "162"])
    track("league_finished", { teams: 16, games });
  track("league_started", { ...events.league_started, teams: 257 });
  track("screen_viewed", { screen: "/teams/private" });
  track("team_saved", { how: "new", note: "private" });
  assert.deepEqual(sent, []);
});
