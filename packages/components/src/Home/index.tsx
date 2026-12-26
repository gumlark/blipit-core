import * as React from "react";
import Icon from "../Icon/index.js";
import { TitleScreen } from "../TitleScreen/index.js";
import { stackedTitle } from "../mediaQueries.js";
import {
  Actions,
  Artwork,
  Footer,
  FooterLink,
  InProgress,
  LeagueRow,
  LeagueRows as List,
  PrimaryBtn,
  Progress,
  Resume,
  SecondaryBtn,
} from "./styles.js";

type League = { id: string; name: string; progress: React.ReactNode };
type HeroProps = {
  name: string;
  title: React.ReactNode;
  tagline: string;
  presenter?: string;
  art: { desktop: string; phone: string; position?: string; mobilePosition?: string };
  leagues?: readonly League[];
  onLeague?: (id: string) => void;
  onStart?: () => void;
  onBrowse?: () => void;
  onExhibition: () => void;
  publicProps?: Record<`data-${string}`, string>;
};
/** Undefined means the library is still loading. The host knows which new-league screen to use. */
export function HomeHero({
  name,
  title,
  tagline,
  presenter = "Gumlark presents",
  art,
  leagues,
  onLeague,
  onStart,
  onBrowse,
  onExhibition,
  publicProps,
}: HeroProps) {
  const count = leagues?.length ?? 0;
  const solo = count === 1 ? leagues?.[0] : undefined;
  return (
    <TitleScreen
      presenter={presenter}
      title={title}
      name={name}
      tagline={tagline}
      artwork={
        <Artwork $position={art.position} $mobile={art.mobilePosition}>
          <source media={stackedTitle} srcSet={art.phone} />
          <img src={art.desktop} alt="" fetchPriority="high" data-testid="home-art" />
        </Artwork>
      }
    >
      <Actions>
        <div data-testid="league-play-teaser" aria-busy={!leagues}>
          {solo ? (
            <PrimaryBtn
              type="button"
              data-testid="home-continue-season-button"
              onClick={() => onLeague?.(solo.id)}
            >
              <Icon name="trophy" size={21} />
              <span>
                Continue {solo.name} <small>{solo.progress}</small>
              </span>
            </PrimaryBtn>
          ) : (
            <PrimaryBtn
              type="button"
              disabled={!leagues}
              onClick={count ? onBrowse : onStart}
              data-testid="home-browse-leagues-button"
              {...publicProps}
            >
              <Icon name="trophy" size={20} />
              {count ? "Your Leagues (" + count + ")" : "Start a League"}
            </PrimaryBtn>
          )}
        </div>
        <SecondaryBtn
          type="button"
          onClick={onExhibition}
          data-testid="home-new-game-button"
          {...publicProps}
        >
          New Exhibition Game
        </SecondaryBtn>
      </Actions>
    </TitleScreen>
  );
}
export function LeagueRows({
  leagues,
  onLeague,
}: {
  leagues?: readonly League[];
  onLeague?: (id: string) => void;
}) {
  if (!leagues || leagues.length < 2) return null;
  return (
    <List aria-label="Your leagues">
      {leagues.slice(0, 3).map(({ id, name, progress }) => (
        <li key={id}>
          <LeagueRow type="button" data-testid="home-league-row" onClick={() => onLeague?.(id)}>
            <Icon name="trophy" size={20} />
            <span>
              Continue {name} <Progress>{progress}</Progress>
            </span>
            <Icon name="open" size={18} />
          </LeagueRow>
        </li>
      ))}
    </List>
  );
}
export type HomeRow = {
  id: string;
  label: React.ReactNode;
  detail?: React.ReactNode;
  score?: React.ReactNode;
  icon?: React.ReactNode;
  onPress?: () => void;
  action?: React.ReactNode;
  testId?: string;
};
export function GamesInProgress({
  games,
  title = "Games in progress",
}: {
  games: readonly HomeRow[];
  title?: string;
}) {
  if (!games.length) return null;
  return (
    <InProgress aria-label={title}>
      <h2>{title}</h2>
      <div>
        {games.map((row) => (
          <Resume type="button" key={row.id} data-testid={row.testId} onClick={row.onPress}>
            {row.icon ?? <Icon name="play" />}
            <span>
              {row.label}
              {row.detail && <small>{row.detail}</small>}
              {row.score && <small>{row.score}</small>}
            </span>
            {row.action ?? <strong>Resume</strong>}
          </Resume>
        ))}
      </div>
    </InProgress>
  );
}
export function RecentChampion({ champion }: { champion: HomeRow }) {
  return (
    <GamesInProgress
      title="Most recent champion"
      games={[
        {
          ...champion,
          icon: champion.icon ?? <Icon name="trophy" />,
          action: champion.action ?? <Icon name="open" />,
        },
      ]}
    />
  );
}

export type StudioLink = {
  href: string;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  onPress?: () => void;
  target?: string;
  rel?: string;
};
export function follow(action?: () => void) {
  return (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      !action ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    action();
  };
}
export type StudioFooterProps = {
  version: string;
  news: StudioLink;
  update?: React.ReactNode;
  credits: StudioLink;
  contact: StudioLink;
  help?: StudioLink;
  feedback?: StudioLink;
  onStudio?: () => void;
  className?: string;
  publicProps?: Record<`data-${string}`, string>;
};
export function StudioFooter({
  version,
  news,
  update,
  credits,
  contact,
  help,
  feedback,
  onStudio,
  className,
  publicProps,
}: StudioFooterProps) {
  const link = (item: StudioLink, label: string, testId?: string) => (
    <FooterLink
      href={item.href}
      target={item.target}
      rel={item.rel ?? (item.target === "_blank" ? "noopener noreferrer" : undefined)}
      onClick={follow(item.onPress)}
      data-testid={testId}
    >
      {item.icon}
      {item.icon && " "}
      {item.label ?? label}
    </FooterLink>
  );
  return (
    <Footer className={className} {...publicProps}>
      <div>
        <FooterLink
          href="https://gumlark.com/?utm_source=blipit"
          target="_blank"
          rel="noopener noreferrer"
          onClick={onStudio}
          data-testid="home-studio-link"
        >
          A Gumlark game
        </FooterLink>
        {link(news, "Version " + version, "home-version")}
        {update}
      </div>
      <div>
        {link(credits, "Credits")}
        {link(contact, "Contact")}
        {help && link(help, "How to Play", "home-help-button")}
        {feedback && (
          <FooterLink
            href={feedback.href}
            target={feedback.target ?? "_blank"}
            rel={feedback.rel ?? "noopener noreferrer"}
            data-testid="home-report-link"
            onClick={(event) => {
              if (!navigator.onLine && contact.onPress) {
                event.preventDefault();
                contact.onPress();
                return;
              }
              follow(feedback.onPress)(event);
            }}
          >
            {feedback.icon}
            {feedback.icon && " "}
            {feedback.label ?? "Report a bug or idea"}
          </FooterLink>
        )}
      </div>
    </Footer>
  );
}
