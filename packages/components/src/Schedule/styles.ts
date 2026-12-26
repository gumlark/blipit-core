import { styled } from "styled-components";
import { mq } from "../mediaQueries.js";
export const DayPicker = styled.nav`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.lg};
  div {
    display: flex;
    gap: ${({ theme }) => theme.spacing.xs};
  }
  button,
  select {
    min-height: ${({ theme }) => theme.sizes.btnLg};
    min-width: 0;
    background: ${({ theme }) => theme.colors.bgInputSm};
    border: 1px solid ${({ theme }) => theme.colors.borderForm};
    color: ${({ theme }) => theme.colors.textDialog};
    font: inherit;
    font-size: ${({ theme }) => theme.fontSizes.subLg};
    padding-inline: ${({ theme }) => theme.spacing.md};
    font-weight: 600;
    border-radius: ${({ theme }) => theme.radii.lg};
    cursor: pointer;
    &:focus-visible {
      outline: 2px solid ${({ theme }) => theme.colors.accentBright};
      outline-offset: 2px;
    }
    &:hover:enabled {
      border-color: ${({ theme }) => theme.colors.accentBright};
    }
  }
  button[aria-pressed="true"] {
    background: ${({ theme }) => theme.colors.bgInput};
    border-color: ${({ theme }) => theme.colors.accentPrimary};
    color: ${({ theme }) => theme.colors.accentBright};
  }
  button:disabled {
    color: ${({ theme }) => theme.colors.textHint};
    cursor: default;
    border-color: ${({ theme }) => theme.colors.borderPanel};
  }
  select {
    max-width: 100%;
  }
  option {
    background: ${({ theme }) => theme.colors.bgInput};
    color: ${({ theme }) => theme.colors.textDialog};
  }
  ${mq.mobile} {
    align-items: stretch;
    flex-direction: column;
    gap: ${({ theme }) => theme.spacing.sm};
    button {
      flex: 1 1 auto;
      padding-inline: ${({ theme }) => theme.spacing.xs};
      font-size: ${({ theme }) => theme.fontSizes.sub};
    }
  }
`;
