import type { ChangeEventHandler, ReactNode } from "react";
import Icon, { type IconName } from "../Icon/index.js";
import { RangeInput, VolumeRow as Row, VolumeIcon } from "./styles.js";
export function VolumeRow({
  label,
  sliderLabel,
  muteLabel,
  volume,
  onToggle,
  onChange,
  icon = "sound",
  muted = volume === 0,
}: {
  label?: ReactNode;
  sliderLabel: string;
  muteLabel: string;
  volume: number;
  onToggle: () => void;
  onChange: ChangeEventHandler<HTMLInputElement>;
  icon?: IconName;
  muted?: boolean;
}) {
  const hint = (muted ? "Unmute " : "Mute ") + muteLabel;
  return (
    <Row data-volume-row="">
      <VolumeIcon type="button" onClick={onToggle} title={hint} aria-label={hint}>
        <Icon name={muted ? "mute" : icon} />
      </VolumeIcon>
      {label}
      <RangeInput
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={volume}
        onChange={onChange}
        aria-label={sliderLabel}
        aria-valuetext={Math.round(volume * 100) + "%"}
      />
    </Row>
  );
}
