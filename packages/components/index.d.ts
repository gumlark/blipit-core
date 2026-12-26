export interface Sport {
  readonly id: string;
  readonly name: string;
  readonly sport: string;
  readonly url: string;
}
export type SportTheme = Partial<
  Record<
    | "accent"
    | "deep"
    | "ink"
    | "cream"
    | "focus"
    | "font"
    | "display"
    | "radius"
    | "position"
    | "phonePosition"
    | "logoWidth"
    | "logoRatio"
    | "logoFit",
    string
  >
>;
export interface BrandedSport extends Sport {
  theme?: SportTheme;
  art: { crest?: string; wordmark: string; scene: string; phone?: string };
  tagline: string;
  action?: string;
}
export function themeTokens(theme: SportTheme): Record<string, string>;
export function renderBrand(config: BrandedSport): string;
export function renderSportCard(config: BrandedSport): string;
