import { createElement as h, useId, useEffect, useRef, useState } from "react";
import { themeTokens } from "./index.js";

export function Brand({ game }) {
  const { name, id, art, theme } = game;
  return h(
    "span",
    { className: "blipit-brand", "data-game": id, style: themeTokens(theme ?? {}) },
    art.crest && h("img", { className: "blipit-crest", src: art.crest, alt: "" }),
    h("span", { className: "blipit-stamp" }, h("img", { src: art.wordmark, alt: name })),
  );
}
const action = (item, active, close) => {
  const shared = {
    key: item.id,
    "aria-label": item.label,
    title: item.label,
    "aria-current": item.id === active ? "page" : undefined,
  };
  const content = [
    h("span", { key: "icon", "aria-hidden": true }, item.icon),
    h("span", { className: "blipit-label", key: "name" }, item.label),
  ];
  return item.href !== undefined
    ? h("a", { ...shared, href: item.href, onClick: close }, content)
    : h(
        "button",
        {
          ...shared,
          type: "button",
          onClick: () => {
            close();
            item.onPress();
          },
        },
        content,
      );
};

/** Narrow-screen overflow stays in flow so it cannot cover a game. */
export function GameHeader({ game, home = "/", items, active }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null),
    root = useRef(null);
  const id = useId();
  const close = () => setOpen(false);
  useEffect(() => {
    if (!open) return;
    const away = (e) => {
      if (!root.current?.contains(e.target)) close();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);
  useEffect(() => {
    setOpen(false);
  }, [active]);
  return h(
    "header",
    {
      className: "blipit-header",
      "data-game": game.id,
      style: themeTokens(game.theme ?? {}),
      ref: root,
      onKeyDown: (e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close();
          trigger.current?.focus();
        }
      },
    },
    h(
      "nav",
      { "aria-label": "Main" },
      h("a", { href: home, "aria-label": game.name + " home" }, h(Brand, { game })),
      ...items.slice(0, 2).map((i) => action(i, active, close)),
      items.length > 2 &&
        h(
          "button",
          {
            type: "button",
            className: "blipit-more-trigger",
            ref: trigger,
            "data-active": items.slice(2).some((item) => item.id === active),
            "aria-controls": id,
            "aria-expanded": open,
            onClick: () => setOpen(!open),
          },
          "More",
        ),
      h(
        "div",
        { id, className: "blipit-overflow", "data-open": open },
        ...items.slice(2).map((i) => action(i, active, close)),
      ),
    ),
  );
}

export function GameFooter({
  studio = "Gumlark",
  version,
  help = "/help/",
  feedback = "mailto:hello@gumlark.com",
  children,
}) {
  return h(
    "footer",
    { className: "blipit-footer" },
    h("span", null, studio, version ? " · " + version : ""),
    children,
    h("a", { href: help }, "Help"),
    h("a", { href: feedback }, "Feedback"),
  );
}
