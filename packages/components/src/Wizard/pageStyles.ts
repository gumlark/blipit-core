import { styled } from "styled-components";
import { mq } from "../mediaQueries.js";
import { FooterActions, Progress, SeedRow } from "./styles.js";

export const Page = styled.section`
  --gutter: ${({ theme }) => theme.spacing.xxl};
  --edge: ${({ theme }) => theme.spacing.lg};
  box-sizing: border-box;
  width: 100%;
  max-width: 1040px;
  height: ${({ theme }) => theme.sizes.page};
  margin-inline: auto;
  padding-inline: max(var(--edge), env(safe-area-inset-left, 0px))
    max(var(--edge), env(safe-area-inset-right, 0px));
  padding-top: var(--edge);
  padding-bottom: calc(var(--edge) + ${({ theme }) => theme.sizes.bottomRoom});
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.colors.textBody};
  :is(button, input, summary, select, textarea, a):focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.accentBright};
    outline-offset: 2px;
  }
  ${mq.mobile} {
    --edge: ${({ theme }) => theme.spacing.sm};
    padding-top: ${({ theme }) => theme.spacing.xs};
    padding-bottom: calc(
      ${({ theme }) => theme.spacing.xs} + ${({ theme }) => theme.sizes.bottomRoom}
    );
    --gutter: ${({ theme }) => theme.spacing.md};
  }
  ${mq.phoneLandscape} {
    --edge: ${({ theme }) => theme.spacing.xs};
  }
`;

// The header and steps scroll with the content. Actions have their own row, never an overlay.
export const Card = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-height: 100%;
  box-sizing: border-box;
  border: 1px solid ${({ theme }) => theme.colors.borderForm};
  border-radius: ${({ theme }) => theme.radii.hero};
  background: ${({ theme }) => theme.colors.bgSurface};
  overflow: hidden;
`;
export const Scroller = styled.div`
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 0;
  scroll-padding-block: ${({ theme }) => theme.spacing.sm};
`;
export const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => theme.spacing.md} var(--gutter);
  border-bottom: 1px solid ${({ theme }) => theme.colors.borderCard};
  ${mq.mobile} {
    padding-block: ${({ theme }) => theme.spacing.xs};
  }
`;
export const Heading = styled.h1`
  margin: 0;
  min-width: 0;
  font-family: ${({ theme }) => theme.fonts.heading};
  font-size: ${({ theme }) => theme.fontSizes.heading};
  line-height: 1.1;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textDialog};
  span {
    color: inherit;
    font: inherit;
  }
`;
export const Body = styled.div`
  padding: 0 var(--gutter) var(--gutter);
  &:not(:has(> ol:first-child)) {
    padding-top: var(--gutter);
  }
  ${mq.mobile} {
    padding-bottom: ${({ theme }) => theme.spacing.sm};
    > ${Progress} {
      margin-bottom: 0;
    }
  }
`;
export const Footer = styled.div`
  flex: none;
  padding: ${({ theme }) => theme.spacing.md} var(--gutter);
  border-top: 1px solid ${({ theme }) => theme.colors.borderCard};
  box-sizing: border-box;
  max-height: 45dvh;
  overflow: auto;
  ${mq.mobile} {
    padding-block: ${({ theme }) => theme.spacing.xs};
  }
`;
export const Actions = styled(FooterActions)`
  flex-wrap: wrap;
  align-items: stretch;
  row-gap: ${({ theme }) => theme.spacing.sm};
  button {
    max-width: 100%;
    min-width: 44px;
    overflow-wrap: anywhere;
    white-space: normal;
    font-size: ${({ theme }) => theme.fontSizes.subLg};
  }
  button:last-child {
    margin-inline-start: auto;
  }
  button[aria-disabled="true"] {
    opacity: 0.75;
    cursor: wait;
  }
`;
export const Disclosure = styled.details`
  min-width: 0;
  overflow-wrap: anywhere;
  summary {
    box-sizing: border-box;
    min-height: 44px;
    padding-block: ${({ theme }) => theme.spacing.md};
    cursor: pointer;
    color: ${({ theme }) => theme.colors.textLink};
    font-weight: 700;
  }
  summary:hover {
    text-decoration: underline;
  }
  :is(input, button, summary):focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.accentBright};
    outline-offset: 2px;
  }
`;
export const SeedFields = styled(SeedRow)`
  flex-wrap: wrap;
  > input {
    flex-basis: 8rem;
    font-size: max(16px, 1rem);
  }
  > * {
    box-sizing: border-box;
    max-width: 100%;
  }
`;
