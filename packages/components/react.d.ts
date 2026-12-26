import type { ReactElement, ReactNode } from "react";
import type { SportTheme } from "./index.js";
export interface GameIdentity {
  id: string;
  name: string;
  theme?: SportTheme;
  art: { wordmark: string; crest?: string };
}
export type NavItem = { id: string; label: string; icon: ReactNode } & (
  { href: string; onPress?: never } | { onPress: () => void; href?: never }
);
export function Brand(props: { game: GameIdentity }): ReactElement;
export function GameHeader(props: {
  game: GameIdentity;
  home?: string;
  items: readonly NavItem[];
  active?: string;
}): ReactElement;
export function GameFooter(props: {
  studio?: string;
  version?: string;
  help?: string;
  feedback?: string;
  children?: ReactNode;
}): ReactElement;
