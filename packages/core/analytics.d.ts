export type AnalyticsApp = "legends" | "dynasty" | "root" | "benchboss";
type Game = {
  manager: "on" | "off";
  view: "classic" | "broadcast" | "radio";
  engine: "new" | "classic";
};
type Season = { teams: number; games: number };
export interface SharedEvents {
  screen_viewed: {
    screen:
      | "home"
      | "help"
      | "leagues"
      | "teams"
      | "stats"
      | "saves"
      | "game"
      | "settings"
      | "exhibition"
      | "credits"
      | "contact"
      | "editor"
      | "other";
  };
  link_clicked: { link: "legends" | "dynasty" | "gumlark" };
  game_started: Game;
  game_finished: Game & { continued: "yes" | "no" };
  league_started: Season & { managed: "yes" | "no"; how: "generated" | "picked" | "next" };
  league_finished: Season;
  team_saved: { how: "new" | "edit" | "import" };
}
type Directory = { screen_viewed: { screen: "home" }; link_clicked: SharedEvents["link_clicked"] };
type Events<A extends AnalyticsApp> = A extends "root" ? Directory : SharedEvents;
export type AnalyticsEvent<A extends AnalyticsApp = AnalyticsApp> = A extends AnalyticsApp
  ? {
      [N in keyof Events<A>]: { app: A; name: N; details: Events<A>[N] };
    }[keyof Events<A>]
  : never;
export type Track<A extends AnalyticsApp> = <N extends keyof Events<A>>(
  name: N,
  details: Events<A>[N],
) => void;
export function isSharedEvent(name: unknown): name is keyof SharedEvents;
export function createAnalytics<A extends AnalyticsApp>(options: {
  app: A;
  enabled?: () => boolean;
  send?: (event: AnalyticsEvent<A>) => void | Promise<void>;
}): Track<A>;
