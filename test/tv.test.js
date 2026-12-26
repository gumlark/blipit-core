import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createElement as h, useState } from "react";
import {
  TransportBar,
  ReplayBar,
  MorePanel,
  SeatPicker,
  AudioMixer,
  BroadcastPanel,
} from "@gumlark/blipit-tv";
const { window } = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "https://example.test",
});
Object.assign(globalThis, {
  window,
  document: window.document,
  HTMLElement: window.HTMLElement,
  Node: window.Node,
  Element: window.Element,
});
const { render, cleanup, screen, fireEvent } = await import("@testing-library/react");
const { userEvent } = await import("@testing-library/user-event");
afterEach(cleanup);
const button = (name) => screen.getByRole("button", { name });
test("keyboard playback, radio and manager visibility", async () => {
  const user = userEvent.setup();
  let paused = false,
    panel = "";
  const props = {
    settings: { watching: "tv", pacing: "slow", camera: "auto" },
    cameraOptions: [{ value: "auto", label: "Director" }],
    pacingOptions: [{ value: "slow", label: "Slow" }],
    playback: { paused, onPausedChange: (v) => (paused = v), onSkip: null, onReplay: () => {} },
    canManage: true,
    onTogglePanel: (v) => (panel = v),
  };
  const view = render(h(TransportBar, props));
  await user.tab();
  await user.keyboard("{Enter}");
  assert.equal(paused, true);
  assert.equal(button("Skip to the end of this play").disabled, true);
  await user.click(button("Manager"));
  assert.equal(panel, "manager");
  view.rerender(
    h(TransportBar, {
      ...props,
      settings: { ...props.settings, watching: "radio" },
      gameOver: true,
    }),
  );
  assert.equal(screen.queryByLabelText("Camera"), null);
  assert.equal(button("Pause").disabled, true);
  assert.equal(screen.queryByLabelText("Replay the last play"), null);
});
test("review seeks and returns live, seat changes preserve the other axes", async () => {
  let position,
    exited = false,
    next;
  render(
    h(ReplayBar, {
      replay: {
        position: 0.5,
        rate: 1,
        onSeek: (v) => (position = v),
        onExit: () => (exited = true),
      },
    }),
  );
  fireEvent.change(screen.getByLabelText("Replay position"), { target: { value: "29" } });
  assert.equal(position, 0.29);
  await userEvent.click(button("Live"));
  assert.ok(exited);
  render(
    h(SeatPicker, {
      seat: { section: 2, row: 0.3, place: 0.7 },
      sections: [{ id: 2, name: "North" }],
      steps: { rows: 10, places: 10 },
      favorites: [],
      onChoose: (v) => (next = v),
      rowNumber: 4,
    }),
  );
  fireEvent.change(screen.getByLabelText("Row, front to back"), { target: { value: 9 } });
  assert.deepEqual(next, { section: 2, row: 0.9, place: 0.7 });
});
test("dismissal returns focus and muting never changes the saved level", async () => {
  const user = userEvent.setup();
  function App() {
    const [open, setOpen] = useState(false);
    const [audio, setAudio] = useState({ id: "tv", label: "TV", level: 37, muted: false });
    return h(
      "div",
      null,
      h("button", { onClick: () => setOpen(true) }, "Open"),
      open &&
        h(
          BroadcastPanel,
          { title: "Settings", onClose: () => setOpen(false) },
          h(AudioMixer, { channels: [audio], onChange: setAudio }),
          h(MorePanel, {
            items: [{ id: "off", kind: "action", label: "No game", onPress: null }],
            onClose: () => setOpen(false),
          }),
        ),
    );
  }
  render(h(App));
  await user.click(button("Open"));
  assert.equal(window.document.activeElement, button("Close"));
  assert.ok(button("No game").disabled);
  await user.click(button("Mute TV"));
  await user.keyboard("{Escape}");
  assert.equal(window.document.activeElement, button("Open"));
  await user.click(button("Open"));
  assert.equal(button("Mute TV").getAttribute("aria-pressed"), "true");
  await user.click(button("Mute TV"));
  assert.equal(screen.getByLabelText("TV").value, "37");
});
