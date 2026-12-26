import { ThemeProvider } from "styled-components";
import { type ReactNode, useMemo } from "react";
import { theme, type AppTheme } from "./theme.js";
export { theme as legendsTheme, type AppTheme };
export type ThemeOverrides = { [K in keyof AppTheme]?: Partial<AppTheme[K]> };
export function gameTheme(overrides: ThemeOverrides = {}): AppTheme {
  return Object.fromEntries(
    Object.entries(theme).map(([key, tokens]) => [
      key,
      { ...tokens, ...overrides[key as keyof AppTheme] },
    ]),
  ) as AppTheme;
}
export function GameThemeProvider({
  overrides,
  children,
}: {
  overrides?: ThemeOverrides;
  children: ReactNode;
}) {
  const resolved = useMemo(() => gameTheme(overrides), [overrides]);
  return <ThemeProvider theme={resolved}>{children}</ThemeProvider>;
}
