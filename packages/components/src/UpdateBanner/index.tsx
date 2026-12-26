import * as React from "react";
import { useTheme } from "styled-components";
import {
  Actions,
  AllChanges,
  Banner,
  LaterButton,
  Lines,
  Message,
  Note,
  Problem,
  Title,
  UpdateNowButton,
} from "./styles.js";

export type News = { version?: string; lines: readonly string[]; hasMore: boolean };
export type UpdateProps = {
  news: News;
  changesUrl: string;
  note?: string;
  hasSaveFailed?: boolean;
  takesFocus?: boolean;
  onLater: () => void;
  onUpdate: () => void;
};
const HEIGHT = "--update-notice-height";
const titleFor = (version?: string): string =>
  version ? `Version ${version} is ready` : "A new version is ready";

export const updateInWords = ({ version, lines }: News) =>
  [titleFor(version) + ".", ...lines].join(" ");
const UpdateBanner: React.FunctionComponent<UpdateProps> = ({
  news,
  changesUrl,
  note,
  hasSaveFailed = false,
  takesFocus = false,
  onLater,
  onUpdate,
}) => {
  const { sizes } = useTheme();
  const ref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const banner = ref.current;
    if (!banner) return;
    const { style } = document.documentElement;
    const measure = () => style.setProperty(HEIGHT, `${banner.offsetHeight}px`);
    // Where the window scrolls, moving to a button with the keyboard keeps it clear as well.
    style.scrollPaddingBottom = sizes.bottomRoom;
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(banner);
    return () => {
      observer?.disconnect();
      style.removeProperty(HEIGHT);
      style.removeProperty("scroll-padding-bottom");
    };
  }, [sizes]);

  const { version, lines, hasMore } = news;
  return (
    <Banner
      ref={ref}
      role="region"
      aria-label="Update"
      onKeyDown={(event) => event.key === "Escape" && onLater()}
      data-testid="update-banner"
    >
      <Message>
        <Title>{titleFor(version)}</Title>
        {lines.length > 0 && (
          <Lines>
            {lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </Lines>
        )}
        <AllChanges href={changesUrl} target="_blank" rel="noopener">
          {hasMore ? "And more: all changes" : "All changes"}
        </AllChanges>
        <Note>{note ?? "You can also update later."}</Note>
        {hasSaveFailed && (
          <Problem role="alert">
            Your game couldn&apos;t be saved, so nothing was updated. Free up some space on your
            device and try again, or finish the game first.
          </Problem>
        )}
      </Message>
      <Actions>
        <LaterButton type="button" onClick={onLater}>
          Later
        </LaterButton>
        <UpdateNowButton type="button" autoFocus={takesFocus} onClick={onUpdate}>
          Update now
        </UpdateNowButton>
      </Actions>
    </Banner>
  );
};

export default UpdateBanner;
