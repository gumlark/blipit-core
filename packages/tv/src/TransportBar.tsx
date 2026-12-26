import type { ComponentPropsWithoutRef, ComponentType, ElementType } from "react";
type Slot<T extends "button" | "select" | "div" | "span"> = ElementType<
  ComponentPropsWithoutRef<T>
>;
export type PanelName = "manager" | "settings" | "seat" | "eyes" | "more";
export type IconName = "play" | "pause" | "skip" | "replay" | "manager" | "settings" | "more";
export type Mode = "tv" | "radio" | "seat" | "eyes";
type Choice<T extends string> = readonly { value: T; label: string }[];
export type TransportProps<P extends string, C extends string> = {
  playback: {
    paused: boolean;
    onPausedChange: (value: boolean) => void;
    onReplay: (() => void) | null;
    onSkip: (() => void) | null;
    pregame: unknown;
  };
  settings: { watching: Mode; pacing: P; camera: C };
  pacingOptions: Choice<P>;
  cameraOptions: Choice<C>;
  onSettingsChange: (change: Partial<{ pacing: P; camera: C }>) => void;
  canManage: boolean;
  gameOver: boolean;
  openPanel: PanelName | null;
  onTogglePanel: (panel: PanelName) => void;
  slots?: {
    Bar?: Slot<"div">;
    Icon?: ComponentType<{ name: IconName }>;
    IconButton?: Slot<"button">;
    SelectBox?: Slot<"select">;
    SkipLabel?: Slot<"span">;
    QuickSelects?: Slot<"div">;
    ManagerLabel?: Slot<"span">;
  };
};
const glyphs = {
  play: "M6 3l14 9-14 9Z",
  pause: "M8 4v16m8-16v16",
  skip: "M5 4l11 8-11 8ZM19 4v16",
  replay: "M3 4v7h7M3 11a9 9 0 1 1 2 8",
  manager: "M3 21a9 7 0 0 1 18 0M17 7a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z",
  settings: "M3 7h6m4 0h8M3 17h12m4 0h2M9 4v6m8 4v6",
  more: "M4 12h1m6 0h1m6 0h1",
};
function SymbolIcon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3.5 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}
export function TransportBar<P extends string, C extends string>({
  slots: {
    Bar = "div",
    Icon = SymbolIcon,
    IconButton = "button",
    SelectBox = "select",
    SkipLabel = "span",
    QuickSelects = "div",
    ManagerLabel = "span",
  } = {},
  pacingOptions: PACING_OPTIONS,
  cameraOptions: CAMERA_OPTIONS,
  playback,
  settings,
  onSettingsChange,
  canManage,
  gameOver,
  openPanel,
  onTogglePanel,
}: TransportProps<P, C>) {
  const { paused, onPausedChange, onSkip, onReplay, pregame } = playback;
  const pauseLabel = paused ? "Resume" : "Pause";
  const managerLabel = canManage ? "Manager" : "Simulation";
  return (
    <Bar
      className="blipit-transport"
      role="toolbar"
      aria-label="Broadcast controls"
      data-testid="broadcast-transport"
    >
      <IconButton
        type="button"
        onClick={() => onPausedChange(!paused)}
        disabled={gameOver}
        aria-label={pauseLabel}
        title={pauseLabel}
      >
        <Icon name={paused ? "play" : "pause"} />
      </IconButton>
      <IconButton
        type="button"
        onClick={onSkip ?? undefined}
        disabled={!onSkip}
        aria-label={pregame ? "Skip intro and start play" : "Skip to the end of this play"}
        title={pregame ? "Skip intro" : "Skip play"}
      >
        <Icon name="skip" />
        {Boolean(pregame) && (
          <SkipLabel className="blipit-skip">
            Skip<span> intro</span>
          </SkipLabel>
        )}
      </IconButton>
      {settings.watching !== "radio" && (
        <IconButton
          type="button"
          onClick={onReplay ?? undefined}
          disabled={!onReplay}
          aria-label="Replay the last play"
          title="Replay"
        >
          <Icon name="replay" />
        </IconButton>
      )}
      <QuickSelects className="blipit-quick">
        <SelectBox
          value={settings.pacing}
          onChange={(e: import("react").ChangeEvent<HTMLSelectElement>) =>
            onSettingsChange({ pacing: e.target.value as P })
          }
          aria-label="Broadcast speed"
        >
          {PACING_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectBox>
        {settings.watching === "tv" && (
          <SelectBox
            value={settings.camera}
            onChange={(e: import("react").ChangeEvent<HTMLSelectElement>) =>
              onSettingsChange({ camera: e.target.value as C })
            }
            aria-label="Camera"
          >
            {CAMERA_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectBox>
        )}
      </QuickSelects>
      <IconButton
        type="button"
        onClick={() => onTogglePanel("manager")}
        aria-expanded={openPanel === "manager"}
        aria-label={managerLabel}
        title={managerLabel}
      >
        <Icon name="manager" />
        <ManagerLabel className="blipit-manager">{managerLabel}</ManagerLabel>
      </IconButton>
      <IconButton
        type="button"
        onClick={() => onTogglePanel("settings")}
        aria-expanded={openPanel === "settings"}
        aria-label="Broadcast settings"
        title="Settings"
      >
        <Icon name="settings" />
      </IconButton>
      <IconButton
        type="button"
        onClick={() => onTogglePanel("more")}
        aria-expanded={openPanel === "more"}
        aria-label="More"
        data-testid="more-button"
        title="More"
      >
        <Icon name="more" />
      </IconButton>
    </Bar>
  );
}
