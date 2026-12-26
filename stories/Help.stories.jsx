import { useRef, useState } from "react";
import { HelpReader, LookControls, useLookControls } from "@gumlark/blipit-components/game";
import "@gumlark/blipit-components/help.css";
import { Example } from "./Example";
export default { title: "Game/Reading and editing" };

const topics = [
  {
    id: "league",
    href: "/help/league",
    title: "Start a league",
    category: "Leagues",
    description: "Build a season with your own teams.",
    sections: [
      {
        id: "clubs",
        title: "Choose clubs",
        content: "Select your teams or generate a full league.",
      },
      {
        id: "divisions",
        title: "Arrange divisions",
        content: "Move clubs between divisions before starting the season.",
      },
    ],
  },
  {
    id: "player",
    href: "/help/player",
    title: "Edit a player",
    category: "Teams",
    description: "Preview the uniform and face.",
    sections: [
      {
        id: "camera",
        title: "Move the camera",
        content: "Use the left and right arrows to turn the player. Press Home to reset.",
      },
    ],
  },
];
export const Help = {
  render: function Help() {
    const [currentId, open] = useState(null);
    const [visible, show] = useState(true);
    const opener = useRef(null);
    return (
      <Example
        name="Help"
        title="Help directory"
        description="Search for season, open an article, then return to the filtered directory."
        code={
          'import { HelpReader } from "@gumlark/blipit-components/game";\nimport "@gumlark/blipit-components/help.css";\n<HelpReader embedded topics={topics} currentId={id} homeHref="/help"\n  onNavigate={openTopic} onBack={closeHelp} query={query} onQueryChange={setQuery} />'
        }
        note="Keep the query in a parent that stays mounted when leaving help. Give each sport its own articles, icons and routes. Use embedded in a game window to keep the game URL intact."
      >
        <button ref={opener} className="action" hidden={visible} onClick={() => show(true)}>
          Open help
        </button>
        {visible && (
          <HelpReader
            embedded
            topics={topics}
            currentId={currentId}
            homeHref="/help"
            onNavigate={open}
            onBack={() => {
              show(false);
              globalThis.requestAnimationFrame(() => opener.current?.focus());
            }}
          />
        )}
      </Example>
    );
  },
};
export const Preview = {
  render: function Preview() {
    const controls = useLookControls({ label: "Camera preview" });
    const { turn, zoom, focus } = controls;
    return (
      <Example
        name="Preview"
        title="Player preview controls"
        description="Drag the dial or use the arrow keys to turn. Use plus and minus to zoom. Press Home to reset."
        code={
          'import { useLookControls, LookControls } from "@gumlark/blipit-components/game";\nconst controls = useLookControls({ onReset: clearPreset });\n<div {...controls.surfaceProps}>\n  <PlayerCamera turn={controls.turn} zoom={controls.zoom} focus={controls.focus} />\n</div>\n<LookControls controls={controls} />'
        }
        note="Map the angle, zoom and framing to the game camera. Keep the touch surface small enough to scroll around it. Leave browser zoom enabled."
      >
        <div
          {...controls.surfaceProps}
          style={{
            ...controls.surfaceProps.style,
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            height: 180,
            background: "#0d322d",
            borderRadius: 14,
            marginBottom: 12,
          }}
        >
          <svg
            width="130"
            height="130"
            viewBox="-64 -64 128 128"
            aria-hidden="true"
            style={{ transform: "rotate(" + turn + "rad) scale(" + zoom + ")" }}
          >
            <circle r="54" stroke="#79d5bd" fill="none" strokeDasharray="2 5" strokeWidth="5" />
            <path d="M0 -45 L18 22 L0 14 L-18 22 Z" fill="#ffcb66" />
          </svg>
        </div>
        <LookControls controls={controls} />
        <output className="outcome">
          {focus === "head" ? "Face" : "Full uniform"} · {Math.round(zoom * 100)}% ·{" "}
          {Math.round((turn * 180) / Math.PI)}°
        </output>
      </Example>
    );
  },
};
