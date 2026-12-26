import { GameHeader, GameFooter } from "@gumlark/blipit-components/react";
import { createRoot } from "react-dom/client";
import { useRef, useState } from "react";
import {
  BroadcastPanel,
  TransportBar,
  useShortcuts,
  useIdleControls,
  useFullscreen,
  Binoculars,
} from "@gumlark/blipit-tv";

Object.defineProperty(document, "fullscreenEnabled", { value: false });
function Stage() {
  const [paused, setPaused] = useState(false);
  const [raised, setRaised] = useState(false);
  const [panel, open] = useState(null);
  const [settings, update] = useState({ pacing: "medium", watching: "tv", camera: "auto" });
  const stage = useRef(null);
  const overlay = useRef(null);
  const full = useFullscreen(stage);
  useShortcuts(!panel, { p: () => setPaused((v) => !v) });
  const { idle } = useIdleControls(overlay, { held: true, locked: !!panel, tapEndsReplay: false });
  return (
    <section className="blipit-tv" ref={stage} data-game="legends" aria-label="Watch">
      <canvas aria-label="Playing surface" />
      <div ref={overlay}>
        <span>{idle ? "Hidden controls" : "Visible controls"}</span>
        <TransportBar
          playback={{
            paused,
            onPausedChange: setPaused,
            pregame: true,
            onSkip: () => setPaused(true),
            onReplay: null,
          }}
          settings={settings}
          onSettingsChange={(patch) => update({ ...settings, ...patch })}
          pacingOptions={[{ value: "medium", label: "Normal" }]}
          cameraOptions={[{ value: "auto", label: "Director" }]}
          canManage
          gameOver={false}
          openPanel={panel}
          onTogglePanel={open}
        />
        {panel && (
          <BroadcastPanel title={panel} onClose={() => open(null)}>
            Options
          </BroadcastPanel>
        )}
        <button onClick={full.toggle}>{full.active ? "Exit fullscreen" : "Fullscreen"}</button>
        <button onClick={() => setRaised(!raised)}>Binoculars</button>
        <Binoculars view={{ subscribe: () => () => {}, binoculars: () => raised }} />
      </div>
    </section>
  );
}
createRoot(document.getElementById("stage")).render(
  <>
    <GameHeader
      game={{ name: "BlipIt", id: "legends", art: { wordmark: "https://asset.test/stamp.svg" } }}
      active="leagues"
      items={[
        {
          id: "leagues",
          label: "Leagues",
          icon: (
            <svg viewBox="0 0 20 20" width="20" height="20">
              <circle cx="10" cy="10" r="6" fill="currentColor" />
            </svg>
          ),
          href: "#league",
        },
        {
          id: "teams",
          label: "Teams",
          icon: (
            <svg viewBox="0 0 20 20" width="20" height="20">
              <circle cx="10" cy="10" r="6" fill="currentColor" />
            </svg>
          ),
          href: "#teams",
        },
        {
          id: "help",
          label: "Help",
          icon: (
            <svg viewBox="0 0 20 20" width="20" height="20">
              <circle cx="10" cy="10" r="6" fill="currentColor" />
            </svg>
          ),
          href: "#help",
        },
        {
          id: "config",
          label: "Settings",
          icon: (
            <svg viewBox="0 0 20 20" width="20" height="20">
              <circle cx="10" cy="10" r="6" fill="currentColor" />
            </svg>
          ),
          onPress: () => (document.body.dataset.settings = "opened"),
        },
      ]}
    />
    <Stage />
    <GameFooter version="1.0" />
  </>,
);
