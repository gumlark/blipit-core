import type { ElementType, ComponentPropsWithoutRef } from "react";
type Slot<T extends "button" | "select" | "div" | "span" | "input"> = ElementType<
  ComponentPropsWithoutRef<T>
>;
export interface ReplayControls {
  position: number;
  onSeek: (position: number) => void;
  rate: number;
  onRateChange: (rate: number) => void;
  onExit: () => void;
}

const RATES = [
  { value: 1, label: "1x" },
  { value: 0.5, label: "0.5x" },
  { value: 0.25, label: "0.25x" },
] as const;

export function ReplayBar({
  replay,
  rates = RATES,
  slots: {
    Bar = "div",
    Badge = "span",
    Seek = "input",
    SelectBox = "select",
    QuietButton = "button",
  } = {},
}: {
  replay: ReplayControls;
  rates?: readonly { value: number; label: string }[];
  slots?: {
    Bar?: Slot<"div">;
    Badge?: Slot<"span">;
    Seek?: Slot<"input">;
    SelectBox?: Slot<"select">;
    QuietButton?: Slot<"button">;
  };
}) {
  const percent = Math.round(replay.position * 100);
  return (
    <Bar
      className="blipit-replay"
      role="group"
      aria-label="Replay controls"
      data-testid="replay-bar"
    >
      <Badge>Replay</Badge>
      <Seek
        type="range"
        min={0}
        max={100}
        value={percent}
        onChange={(e: import("react").ChangeEvent<HTMLInputElement>) =>
          replay.onSeek(Number(e.target.value) / 100)
        }
        aria-label="Replay position"
        aria-valuetext={`${percent}%`}
      />
      <SelectBox
        value={replay.rate}
        onChange={(e: import("react").ChangeEvent<HTMLSelectElement>) =>
          replay.onRateChange(Number(e.target.value))
        }
        aria-label="Replay speed"
      >
        {rates.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectBox>
      <QuietButton type="button" onClick={replay.onExit}>
        Live
      </QuietButton>
    </Bar>
  );
}
