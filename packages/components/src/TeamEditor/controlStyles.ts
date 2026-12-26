import { styled, css } from "styled-components";

export const ring = css`
  outline: 3px solid ${({ theme }) => theme.colors.accentPrimary};
  outline-offset: 2px;
`;

/** One line of a player's page: what it is, the control, and how it is now. */
export const ControlRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  min-width: 0;
  > input[type="range"] {
    flex-basis: min(100%, 5em);
  }
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.sizes.btnLg};
  margin-bottom: ${({ theme }) => theme.spacing.sm};
`;

export const ControlLabel = styled.label`
  flex: none;
  width: min(100%, max(84px, 6em));
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.md};
`;

export const ControlValue = styled.output`
  flex: none;
  width: min(100%, max(88px, 6em));
  overflow-wrap: anywhere;
  font-size: ${({ theme }) => theme.fontSizes.md};
  text-align: right;
`;

export const ControlNote = styled.p`
  margin: 0 0 ${({ theme }) => theme.spacing.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.base};
  line-height: 1.35;
`;

export const Slider = styled.input`
  flex: 1;
  width: 100%;
  min-width: 0;
  height: ${({ theme }) => theme.sizes.btnLg};
  margin: 0;
  accent-color: ${({ theme }) => theme.colors.accentPrimary};
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
  }
`;

export const StepperButton = styled.button`
  flex: none;
  width: ${({ theme }) => theme.sizes.btnLg};
  height: ${({ theme }) => theme.sizes.btnLg};
  color: ${({ theme }) => theme.colors.textLink};
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.lg};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSizes.f20};
  cursor: pointer;
  touch-action: manipulation;

  &:focus-visible {
    ${ring}
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

/** A native control that covers its drawing, so that taps, arrow keys and screen readers work. */
export const covering = css`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
`;

export const Tick = styled.span`
  position: absolute;
  top: -5px;
  left: -4px;
  display: none;
  place-items: center;
  width: 19px;
  height: 19px;
  color: ${({ theme }) => theme.colors.btnPrimaryText};
  background: ${({ theme }) => theme.colors.accentPrimary};
  border-radius: ${({ theme }) => theme.radii.full};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  pointer-events: none;
`;

// ── Colors ────────────────────────────────────────────────────────────────────

export const SwatchRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  flex: 1 1 min(100%, 9em);
  min-width: 0;
`;

export const SwatchDot = styled.span<{ $color: string }>`
  display: grid;
  place-items: center;
  width: min(34px, 100% - 4px);
  line-height: 1;
  aspect-ratio: 1;
  color: ${({ theme }) => theme.colors.textLink};
  background: ${({ $color }) => $color};
  border: 1px solid ${({ theme }) => theme.colors.textDimmer};
  border-radius: ${({ theme }) => theme.radii.full};
  font-size: ${({ theme }) => theme.fontSizes.f20};
`;

export const Swatch = styled.label`
  position: relative;
  display: grid;
  flex: 1 1 44px;
  min-width: 44px;
  place-items: center;
  height: ${({ theme }) => theme.sizes.btnLg};

  > input {
    ${covering}
  }

  > :checked ~ ${SwatchDot} {
    box-shadow:
      0 0 0 2px ${({ theme }) => theme.colors.bgGame},
      0 0 0 4px ${({ theme }) => theme.colors.textPrimary};
  }

  > :checked ~ ${Tick} {
    display: grid;
  }

  > :focus-visible ~ ${SwatchDot} {
    ${ring}
  }
`;

// ── A few choices side by side ────────────────────────────────────────────────

export const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  flex: 1 1 min(100%, 9em);
  min-width: 0;
  overflow: hidden;
  border: 1px solid ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.lg};

  &:has(:focus-visible) {
    ${ring}
  }
`;

export const Choice = styled.label`
  position: relative;
  min-width: 44px;
  flex: 1 1 3.5em;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.colors.textLink};
  font-size: ${({ theme }) => theme.fontSizes.md};
  text-align: center;

  & + & {
    border-left: 1px solid ${({ theme }) => theme.colors.borderPanel};
  }

  > input {
    ${covering}
  }

  > span {
    display: grid;
    place-items: center;
    min-height: ${({ theme }) => theme.sizes.btnLg};
  }

  > :checked + span {
    color: ${({ theme }) => theme.colors.textPrimary};
    background: ${({ theme }) => theme.colors.borderCard};
    box-shadow: inset 0 -3px ${({ theme }) => theme.colors.accentPrimary};
    font-weight: 700;
  }
`;

export const ToggleTrack = styled.span`
  position: relative;
  flex: none;
  width: 34px;
  height: 20px;
  background: ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.pill};

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    background: ${({ theme }) => theme.colors.textMuted};
    border-radius: ${({ theme }) => theme.radii.full};
  }
`;

export const Toggle = styled.label`
  position: relative;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  min-height: ${({ theme }) => theme.sizes.btnLg};
  padding: 0 ${({ theme }) => theme.spacing.md};
  color: ${({ theme }) => theme.colors.textLink};
  border: 1px solid ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.lg};
  font-size: ${({ theme }) => theme.fontSizes.md};

  > input {
    ${covering}
  }

  &:has(:focus-visible) {
    ${ring}
  }

  &:has(:checked) {
    color: ${({ theme }) => theme.colors.textPrimary};
  }

  > :checked ~ ${ToggleTrack} {
    background: ${({ theme }) => theme.colors.accentPrimary};

    &::after {
      left: 16px;
      background: ${({ theme }) => theme.colors.btnPrimaryText};
    }
  }
`;
