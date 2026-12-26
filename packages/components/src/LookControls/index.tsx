import * as React from "react";
import { styled } from "styled-components";
import Icon from "../Icon/index.js";
import type { LookController } from "./useLookControls.js";
export * from "./useLookControls.js";

const Group = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
`;

const Button = styled.button`
  display: inline-grid;
  place-items: center;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  padding: 0;
  color: ${({ theme }) => theme.colors.textPrimary};
  background: ${({ theme }) => theme.colors.bgInput};
  border: 1px solid ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.lg};
  cursor: pointer;
  &[aria-disabled="true"] {
    cursor: default;
    color: ${({ theme }) => theme.colors.textMuted};
    background: ${({ theme }) => theme.colors.bgSurface};
  }
  &:hover:not([aria-disabled="true"]) {
    color: ${({ theme }) => theme.colors.accentBright};
    border-color: currentColor;
  }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.accentBright};
    outline-offset: -3px;
  }
  svg,
  path,
  circle {
    color: inherit;
  }
`;

function Magnifier({ plus }: { plus?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M15 15l6 6M7 10h6" />
      {plus && <path d="M10 7v6" />}
    </svg>
  );
}

/** Direct manipulation has a keyboard and single-tap equivalent. Keep buttons mounted
 * and focusable at zoom limits so reaching a bound never drops keyboard focus. */
export function LookControls<F extends string = never>({
  controls,
  className,
  label = "Preview controls",
}: {
  controls: LookController<F>;
  className?: string;
  label?: string;
}) {
  const { focus, setFocus, rotate, zoomIn, zoomOut, canZoomIn, canZoomOut, reset, disabled } =
    controls;
  const full = focus === "full";
  function button(
    id: string,
    name: string,
    action: () => void,
    glyph: React.ReactNode,
    unavailable = false,
  ) {
    return (
      <Button
        type="button"
        aria-label={name}
        title={name}
        data-testid={"look-" + id}
        aria-disabled={disabled || unavailable}
        disabled={disabled}
        onClick={unavailable ? undefined : action}
      >
        {glyph}
      </Button>
    );
  }
  return (
    <Group role="group" className={className} aria-label={label} data-testid="look-controls">
      {button("left", "Turn left", () => rotate(-1), <Icon name="turnLeft" size={22} />)}
      {button("right", "Turn right", () => rotate(1), <Icon name="turnRight" size={22} />)}
      {button("zoom-out", "Zoom out", zoomOut, <Magnifier />, !canZoomOut)}
      {button("zoom-in", "Zoom in", zoomIn, <Magnifier plus />, !canZoomIn)}
      {button(
        "frame",
        full ? "Zoom in on face" : "Show full uniform",
        () => setFocus(full ? "head" : "full"),
        <Icon name={full ? "shrink" : "expand"} size={22} />,
      )}
      {button("reset", "Reset view", reset, <Icon name="replay" size={22} />)}
    </Group>
  );
}
