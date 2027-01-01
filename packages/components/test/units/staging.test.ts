import { afterEach, expect, it } from "vitest";
import { createStagingBanner } from "@gumlark/blipit-components/staging";

afterEach(() => document.body.replaceChildren());

it("leaves placement and the decision to offer sign-in to the game", () => {
  const { element, setSignIn } = createStagingBanner(document);
  expect(element.isConnected).toBe(false);
  expect(element.matches('aside[aria-label="Environment"][aria-live="polite"]')).toBe(true);
  expect(element.textContent).toBe("Staging · Test saves stay on this site");
  expect(element.tabIndex).toBe(-1);
  expect(element.querySelector("a")).toBeNull();
  document.body.append(element);
  setSignIn("/sign-in.html?at=1");
  const link = element.querySelector("a")!;
  expect(link.textContent).toBe("Sign in for updates (new tab)");
  expect(link.target).toBe("_blank");
  expect(link.rel).toBe("noopener noreferrer");
  link.focus();
  setSignIn("/sign-in.html?at=2");
  expect(element.querySelectorAll("a")).toHaveLength(1);
  expect(link.search).toBe("?at=2");
  expect(document.activeElement).toBe(link);
  setSignIn(null);
  expect(element.querySelector("a")).toBeNull();
  expect(document.activeElement).toBe(element);
});

it("does not move focus away from the game when sign-in clears", () => {
  const { element, setSignIn } = createStagingBanner(document);
  const game = document.createElement("button");
  document.body.append(element, game);
  game.focus();
  setSignIn("/sign-in");
  setSignIn(null);
  expect(document.activeElement).toBe(game);
});

it.each(["//other.test", "/\\other.test", "javascript:alert(1)", "https://other.test/"])(
  "refuses a non-local path %s",
  (path) => {
    const { element, setSignIn } = createStagingBanner(document);
    expect(() => setSignIn(path)).toThrow();
    expect(element.querySelector("a")).toBeNull();
  },
);
