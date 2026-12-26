import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createElement as h } from "react";
import {
  GameThemeProvider,
  gameTheme,
  legendsTheme,
  HomeHero,
  GamesInProgress,
  LeagueRows,
  StudioFooter,
  Divisions,
  ScheduleDays,
  Steps,
  CareerCard,
  StatTable,
  VolumeRow,
  UpdateBanner,
  ErrorScreen,
  ModalShell,
} from "@gumlark/blipit-components/game";
import { ReplayBar, MorePanel, SeatPicker, AudioMixer, BroadcastPanel } from "@gumlark/blipit-tv";
const { window } = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://example.test/",
});
Object.assign(globalThis, {
  window,
  document: window.document,
  HTMLElement: window.HTMLElement,
  Node: window.Node,
  Element: window.Element,
});
const { render, cleanup, screen, fireEvent } = await import("@testing-library/react");
const view = (component, props, ...children) =>
  h(GameThemeProvider, {}, h(component, props, ...children));
afterEach(cleanup);
const button = (name) => screen.getByRole("button", { name });
test("a game overrides colors without changing the other sport's defaults", () => {
  const hockey = gameTheme({ colors: { accentBright: "#55ddff" } });
  assert.equal(hockey.colors.accentBright, "#55ddff");
  assert.notEqual(legendsTheme.colors.accentBright, hockey.colors.accentBright);
  assert.equal(legendsTheme.colors.cardStock, hockey.colors.cardStock);
});
test("the home action distinguishes loading, empty, solo and multiple leagues", () => {
  let choice;
  const props = {
    name: "BlipIt",
    title: "Name",
    tagline: "Play",
    art: { desktop: "wide", phone: "small" },
    onStart: () => (choice = "start"),
    onLeague: (id) => (choice = id),
    onBrowse: () => (choice = "browse"),
    onExhibition: () => (choice = "exhibition"),
  };
  const leagues = [
    { id: "a", name: "A", progress: "Day 1" },
    { id: "b", name: "B", progress: "Day 2" },
  ];
  const home = (items) => view(HomeHero, { ...props, leagues: items });
  const { rerender } = render(home(undefined));
  assert.ok(button("Start a League").disabled);
  rerender(home([]));
  fireEvent.click(button("Start a League"));
  assert.equal(choice, "start");
  rerender(home(leagues.slice(0, 1)));
  fireEvent.click(button(/Continue A/));
  assert.equal(choice, "a");
  rerender(home(leagues));
  fireEvent.click(button("Your Leagues (2)"));
  assert.equal(choice, "browse");
  fireEvent.click(button("New Exhibition Game"));
  assert.equal(choice, "exhibition");
  rerender(view(LeagueRows, { leagues, onLeague: props.onLeague }));
  fireEvent.click(button(/Continue B/));
  assert.equal(choice, "b");
  rerender(
    view(GamesInProgress, {
      games: leagues.map(({ id, name }) => ({
        id,
        label: name,
        detail: "In progress",
        score: "2–1",
        onPress: () => (choice = id),
      })),
    }),
  );
  fireEvent.click(button(/A\s*In progress/));
  assert.equal(choice, "a");
});
test("modified clicks preserve normal link behavior", () => {
  let calls = 0;
  const contact = { href: "#contact", onPress: () => calls++ };
  render(
    view(StudioFooter, {
      version: "1",
      news: { href: "#news" },
      credits: { href: "#credits" },
      contact,
    }),
  );
  const link = screen.getByRole("link", { name: "Contact" });
  assert.equal(fireEvent.click(link, { ctrlKey: true }), true);
  assert.equal(calls, 0);
  assert.equal(fireEvent.click(link), false);
  assert.equal(calls, 1);
});
test("swaps and redraws are explicit, date navigation honors missing dates", () => {
  let swap,
    day,
    draws = 0;
  const { rerender } = render(
    view(Divisions, {
      leagues: [{ id: "l", name: "North" }],
      divisions: ["East", "West"].map((name, i) => ({
        id: name,
        leagueId: "l",
        teamIds: [i],
        name,
      })),
      teamNames: ["Tigers", "Wolves"],
      names: {},
      maxLength: 50,
      errors: [],
      onSwap: (a, b) => (swap = [a, b]),
      onRename: () => {},
      onDraw: () => draws++,
    }),
  );
  fireEvent.click(button("Tigers"));
  assert.ok(button("Tigers").getAttribute("aria-pressed") === "true");
  fireEvent.click(button("Wolves"));
  assert.deepEqual(swap, [0, 1]);
  fireEvent.click(button("Draw again"));
  assert.equal(draws, 1);
  rerender(
    view(ScheduleDays, {
      currentDay: 1,
      selected: 1,
      days: [
        { day: 1, label: "Day one" },
        { day: 2, label: "Day two" },
      ],
      onChange: (d) => (day = d),
    }),
  );
  assert.ok(button("Yesterday").disabled);
  fireEvent.click(button("Tomorrow"));
  assert.equal(day, 2);
  fireEvent.change(screen.getByLabelText("Schedule day"), { target: { value: "all" } });
  assert.equal(day, "all");
});
test("a card folds whole seasons and expands when an older playoff row is selected", () => {
  const card = (size, chosenKey) =>
    view(
      CareerCard,
      { name: "Sam", number: 14, fact: "A champion" },
      h(StatTable, {
        caption: "Record",
        columns: [{ name: "Games", short: "G", value: (t) => t }],
        rows: {
          older: null,
          career: null,
          others: [],
          leagues: [
            {
              key: "league",
              name: "North",
              rows: Array.from({ length: size }, (_, i) =>
                ["R", "P"].map((phase) => ({
                  part: {
                    key: i + phase,
                    seasonKey: String(i),
                    label: i + phase,
                    fullName: i + phase,
                  },
                  totals: i,
                })),
              ).flat(),
            },
          ],
        },
        chosenKey,
        onChoose: () => {},
      }),
    );
  const { rerender } = render(card(5, "4R"));
  assert.equal(screen.queryByText(/Show all/), null);
  rerender(card(9, "8R"));
  assert.equal(screen.queryByText("3P"), null);
  assert.ok(screen.getByText("4R"));
  assert.ok(screen.getByText("4P"));
  fireEvent.click(button("Show all 9 seasons"));
  assert.ok(screen.getByText("0R"));
  fireEvent.click(button("Show only the last seasons"));
  rerender(card(9, "1P"));
  assert.ok(screen.getByText("1R"));
  assert.ok(screen.getByText("1P"));
});
test("audio, updates and recovery stay under the host's control", () => {
  let muted = 0;
  const { rerender } = render(
    view(VolumeRow, {
      label: "Music",
      sliderLabel: "Music volume",
      muteLabel: "music",
      volume: 0.75,
      onChange: () => {},
      onToggle: () => muted++,
    }),
  );
  fireEvent.click(button("Mute music"));
  assert.equal(muted, 1);
  assert.equal(screen.getByLabelText("Music volume").getAttribute("aria-valuetext"), "75%");
  rerender(
    view(UpdateBanner, {
      news: { lines: [], hasMore: false },
      changesUrl: "#news",
      hasSaveFailed: true,
      onUpdate: () => {},
      onLater: () => {},
    }),
  );
  assert.ok(screen.getByRole("alert"));
  rerender(
    view(ErrorScreen, {
      message: "Oops",
      isChunkLoad: false,
      onHardReload: () => {},
      onReload: () => {},
      contactEmail: "hello@gumlark.com",
      issueUrl: "#report",
      emailUrl: "#email",
    }),
  );
  assert.equal(screen.queryByRole("button", { name: "Reset & Reload" }), null);
});
test("the TV adapter can name the panel, audio controls and seats and offer fast replay", () => {
  let rate;
  render(
    view(
      BroadcastPanel,
      {
        title: "Menu",
        role: "dialog",
        label: "Game controls",
        closeLabel: "Close settings",
        onClose: () => {},
      },
      h(MorePanel, {
        items: [{ id: "tv", kind: "action", label: "TV", pressed: true, onPress: () => {} }],
        onClose: () => {},
      }),
      h(AudioMixer, {
        channels: [
          {
            label: "Alerts",
            sliderLabel: "Alerts and chime volume",
            level: 22,
            muted: false,
            id: "alerts",
          },
        ],
        onChange: () => {},
      }),
      h(SeatPicker, {
        seat: { section: 1, row: 0, place: 0 },
        favorites: [],
        sections: [{ id: 1, name: "Front" }],
        rowNumber: 1,
        steps: { rows: 5, places: 7 },
        rowText: "Front row",
        seatText: "Seat one",
        onChoose: () => {},
      }),
      h(ReplayBar, {
        rates: [
          { label: "1x", value: 1 },
          { label: "2x", value: 2 },
        ],
        replay: {
          position: 0,
          rate: 1,
          onRateChange: (r) => (rate = r),
          onSeek: () => {},
          onExit: () => {},
        },
      }),
    ),
  );
  assert.ok(screen.getByRole("dialog", { name: "Game controls" }));
  assert.ok(button("Close settings"));
  assert.equal(button("TV").getAttribute("aria-pressed"), "true");
  assert.ok(screen.getByRole("slider", { name: "Alerts and chime volume" }));
  assert.equal(
    screen.getByLabelText("Seat along the row").getAttribute("aria-valuetext"),
    "Seat one",
  );
  fireEvent.change(screen.getByLabelText("Replay speed"), { target: { value: "2" } });
  assert.equal(rate, 2);
});
test("unmounting an open modal restores focus when the browser dropped it", async () => {
  const original = window.document.createElement("button");
  window.document.body.append(original);
  original.focus();
  const proto = window.HTMLDialogElement.prototype;
  proto.showModal = function () {
    this.open = true;
    this.querySelector("button").focus();
  };
  proto.close = function () {
    this.open = false;
  };
  const modal = render(
    view(ModalShell, { open: true, title: "Settings", onClose: () => {} }, "Controls"),
  );
  modal.unmount();
  await Promise.resolve();
  assert.equal(window.document.activeElement, original);
  original.remove();
});

test("league wizards only allow backtracking, editors can select any step", () => {
  let selected;
  const props = {
    steps: ["Identity", "Roster", "Save"],
    position: 1,
    onBack: (i) => (selected = i),
  };
  const { rerender } = render(view(Steps, props));
  fireEvent.click(button("Identity"));
  assert.equal(selected, 0);
  assert.equal(screen.queryByRole("button", { name: "Save" }), null);
  rerender(view(Steps, { ...props, label: "Teams", onSelect: (i) => (selected = i) }));
  fireEvent.click(button("Save"));
  assert.equal(selected, 2);
  assert.ok(screen.getByRole("listitem", { current: "step" }));
  rerender(view(Steps, { ...props, disabled: true, onSelect: () => assert.fail() }));
  assert.ok(button("Save").disabled);
});
