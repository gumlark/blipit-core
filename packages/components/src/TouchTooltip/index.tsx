import * as React from "react";

import Icon from "../Icon/index.js";

import { Bubble, BubbleCloseButton, Trigger, Wrapper } from "./styles.js";

interface Props {
  /** The tooltip body text. Wired to the bubble (referenced by `aria-describedby`)
   *  and the native `title` attribute so screen readers and right-click "inspect"
   *  still surface it. The trigger button uses a short generic `aria-label`
   *  ("More info") to avoid overly verbose announcements. */
  label: string;
  /** Trigger glyph. Defaults to the ⓘ info icon used throughout the app. */
  children?: React.ReactNode;
  /** Optional test id forwarded to the trigger button. */
  triggerTestId?: string;
}

/** Hover previews the description. Tapping or clicking pins it until dismissed. */
const TouchTooltip: React.FunctionComponent<Props> = ({ label, children = "ⓘ", triggerTestId }) => {
  const [pinned, setPinned] = React.useState(false);
  const [hover, setHover] = React.useState<"outside" | "preview" | "dismissed">("outside");
  const open = pinned || hover === "preview";
  const wrapperRef = React.useRef<HTMLSpanElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const bubbleId = React.useId();

  const close = React.useCallback(() => {
    setPinned(false);
    setHover((state) => (state === "outside" ? state : "dismissed"));
  }, []);

  // Close on outside pointer-down or Escape key.
  React.useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        close();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Consume Escape before React panel handlers and the native dialog cancel action.
        e.preventDefault();
        e.stopImmediatePropagation();
        if (wrapperRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
        close();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, close]);

  return (
    <Wrapper
      ref={wrapperRef}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && window.matchMedia?.("(hover: hover)").matches)
          setHover("preview");
      }}
      onPointerLeave={() => setHover("outside")}
    >
      <Trigger
        ref={triggerRef}
        type="button"
        aria-label="More info"
        aria-describedby={open ? bubbleId : undefined}
        aria-expanded={open}
        title={hover === "outside" ? label : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (pinned) close();
          else setPinned(true);
        }}
        data-testid={triggerTestId}
      >
        {children}
      </Trigger>
      <Bubble
        id={bubbleId}
        hidden={!open}
        role="tooltip"
        aria-hidden={!open}
        data-testid="touch-tooltip-bubble"
      >
        {/*
         * × close button — only visible on touch devices via CSS (hover: none).
         * Gives an explicit dismiss affordance without requiring tap-outside.
         */}
        <BubbleCloseButton
          type="button"
          aria-label="Dismiss tooltip"
          onClick={(e) => {
            e.stopPropagation();
            close();
            // Restore focus to the trigger so keyboard and touch+keyboard users
            // don't lose their place when the bubble closes.
            triggerRef.current?.focus();
          }}
          data-testid="touch-tooltip-close"
        >
          <Icon name="close" />
        </BubbleCloseButton>
        {label}
      </Bubble>
    </Wrapper>
  );
};

export default TouchTooltip;
