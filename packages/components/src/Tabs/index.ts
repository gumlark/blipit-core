import * as React from "react";

export const tabId = (panelId: string, tab: string) => `${panelId}-tab-${tab}`;

type TabsOptions<T extends string> = {
  tabs: readonly { id: T }[];
  open: T;
  panelId: string;
  onOpen: (id: T) => void;
};

/** Roving focus for a horizontal tablist that updates one persistent panel. */
export function useTabs<T extends string>({ tabs, open, panelId, onOpen }: TabsOptions<T>) {
  const buttons = React.useRef(new Map<T, HTMLButtonElement>());
  return (id: T) => ({
    id: tabId(panelId, id),
    type: "button" as const,
    role: "tab",
    "aria-controls": panelId,
    "aria-selected": open === id,
    tabIndex: open === id ? 0 : -1,
    ref: (el: HTMLButtonElement | null) => {
      if (el) buttons.current.set(id, el);
      else buttons.current.delete(id);
    },
    onClick: () => onOpen(id),
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.defaultPrevented
      )
        return;
      const at = tabs.findIndex((tab) => tab.id === id);
      if (at < 0) return;
      let to: number;
      switch (event.key) {
        case "ArrowLeft":
          to = (at + tabs.length - 1) % tabs.length;
          break;
        case "ArrowRight":
          to = (at + 1) % tabs.length;
          break;
        case "Home":
          to = 0;
          break;
        case "End":
          to = tabs.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      const next = tabs[to].id;
      if (next !== open) onOpen(next);
      buttons.current.get(next)?.focus();
    },
  });
}
