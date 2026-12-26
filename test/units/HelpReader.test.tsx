import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GameThemeProvider, HelpReader } from "@gumlark/blipit-components/game";
import { afterEach, describe, expect, it, vi } from "vitest";

const initialUrl = location.href;
afterEach(() => {
  cleanup();
  history.replaceState(null, "", initialUrl);
});
const topics = [
  {
    id: "saves",
    href: "/help/saves/",
    title: "Saved games",
    description: "Continue a game on this device.",
    category: "Look something up",
    icon: <svg aria-hidden="true" />,
    keywords: ["autosave"],
    sections: [
      {
        id: "where",
        title: "Where did my save go?",
        content: (
          <p>
            Check the <strong>original browser</strong>.
          </p>
        ),
        searchText: "original browser",
      },
      { id: "transfer", title: "Move a save", content: <p>Back up your games.</p> },
    ],
  },
  {
    id: "manager",
    href: "/help/manager-mode/",
    title: "Manager Mode",
    description: "Decide when to step in.",
    category: "Take charge",
    sections: [
      { id: "decisions", title: "What each question means", content: <p>Consider your roster.</p> },
    ],
  },
];

function Reader({
  initialId = null,
  navigate = vi.fn(),
  back = vi.fn(),
  backLabel,
  title,
}: {
  initialId?: string | null;
  navigate?: (id: string | null) => void;
  back?: () => void;
  backLabel?: string;
  title?: string;
}) {
  const [id, setId] = React.useState(initialId);
  return (
    <GameThemeProvider>
      <HelpReader
        topics={topics}
        currentId={id}
        onNavigate={(next) => {
          navigate(next);
          setId(next);
        }}
        homeHref="/help/"
        onBack={back}
        backLabel={backLabel}
        title={title}
      >
        <a href="/contact">Report a bug</a>
      </HelpReader>
    </GameThemeProvider>
  );
}

const heading = (name: string) => screen.getByRole("heading", { name, level: 1 });
const savedGames = () => screen.getByRole("link", { name: /Saved games/ });
const allTopics = () => screen.getByRole("link", { name: /All topics/ });
const search = () => screen.getByRole("searchbox", { name: "Search help" });

describe("HelpReader", () => {
  it("keeps game-specific links and groups discoverable by their names", async () => {
    const back = vi.fn();
    render(<Reader back={back} />);
    expect(heading("How to Play")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Look something up" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Take charge" })).toBeVisible();
    expect(savedGames()).toHaveAttribute("href", "/help/saves/");
    expect(screen.getByRole("link", { name: /Manager Mode/ })).toHaveAttribute(
      "href",
      "/help/manager-mode/",
    );
    expect(screen.getByRole("link", { name: "Report a bug" })).toHaveAttribute("href", "/contact");
    await userEvent.click(screen.getByRole("button", { name: /Back/ }));
    expect(back).toHaveBeenCalledOnce();
  });

  it("finds a topic by descriptions, keywords, section titles and index text without moving focus", () => {
    render(<Reader />);
    search().focus();
    for (const query of ["this device", "  AuToSaVe  ", "Move a save", "original browser"]) {
      fireEvent.change(search(), { target: { value: query } });
      expect(savedGames()).toBeVisible();
      expect(screen.queryByRole("link", { name: /Manager Mode/ })).toBeNull();
      expect(search()).toHaveFocus();
    }
    fireEvent.change(search(), { target: { value: "no such answer" } });
    expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
    expect(screen.queryByRole("link", { name: /Saved games/ })).toBeNull();
    fireEvent.change(search(), { target: { value: "" } });
    expect(savedGames()).toBeVisible();
    expect(screen.getByRole("link", { name: /Manager Mode/ })).toBeVisible();
  });

  it("opens a filtered topic with Enter and restores the query when returning to All topics", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    render(<Reader navigate={navigate} />);
    await user.type(search(), "autosave");
    savedGames().focus();
    await user.keyboard("{Enter}");
    expect(navigate).toHaveBeenLastCalledWith("saves");
    expect(heading("Saved games")).toHaveFocus();
    expect(screen.getByText("original browser").tagName).toBe("STRONG");
    expect(allTopics()).toHaveAttribute("href", "/help/");
    allTopics().focus();
    await user.keyboard("{Enter}");
    expect(navigate).toHaveBeenLastCalledWith(null);
    expect(heading("How to Play")).toHaveFocus();
    expect(search()).toHaveValue("autosave");
    expect(screen.queryByRole("link", { name: /Manager Mode/ })).toBeNull();
  });

  it("offers real section anchors on direct topic entry and keeps them separate from topic routes", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    render(<Reader initialId="saves" navigate={navigate} />);
    for (const { id, title } of topics[0].sections) {
      const link = screen.getByRole("link", { name: title });
      expect(link).toHaveAttribute("href", "#" + id);
      const target = document.getElementById(id);
      expect(target).toHaveTextContent(title);
      link.focus();
      await user.keyboard("{Enter}");
      expect(target).toHaveFocus();
      expect(navigate).not.toHaveBeenCalled();
    }
  });

  it("preserves browser handling of modified and auxiliary clicks in either direction", () => {
    const navigate = vi.fn();
    const native = vi.fn();
    // Observe the bubbling event before suppressing jsdom's unsupported document navigation.
    render(
      <div
        onClick={(event) => {
          native(event.defaultPrevented);
          event.preventDefault();
        }}
      >
        <Reader navigate={navigate} />
      </div>,
    );
    for (const link of [savedGames, allTopics]) {
      navigate.mockClear();
      for (const change of [
        { ctrlKey: true },
        { metaKey: true },
        { altKey: true },
        { shiftKey: true },
        { button: 1 },
      ]) {
        fireEvent.click(link(), change);
        expect(native).toHaveBeenLastCalledWith(false);
        expect(navigate).not.toHaveBeenCalled();
      }
      fireEvent.click(link());
      expect(navigate).toHaveBeenCalledOnce();
    }
  });

  it("keeps touch navigation and the host's return action distinct", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    const back = vi.fn();
    render(
      <Reader title="Hockey help" backLabel="Return to the rink" navigate={navigate} back={back} />,
    );
    expect(heading("Hockey help")).toBeVisible();
    await user.pointer({ keys: "[TouchA]", target: savedGames() });
    expect(navigate).toHaveBeenCalledWith("saves");
    expect(heading("Saved games")).toHaveFocus();
    await user.pointer({ keys: "[TouchA]", target: allTopics() });
    expect(navigate).toHaveBeenLastCalledWith(null);
    expect(heading("Hockey help")).toHaveFocus();
    await user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name: /Return to the rink/ }),
    });
    expect(back).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledTimes(2);
  });

  it("recovers from an unknown topic without silently changing the route", async () => {
    const navigate = vi.fn();
    render(<Reader initialId="moved" navigate={navigate} />);
    expect(heading("Topic not found")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent(/choose another topic/i);
    expect(navigate).not.toHaveBeenCalled();
    await userEvent.click(allTopics());
    expect(navigate).toHaveBeenCalledWith(null);
    expect(heading("How to Play")).toHaveFocus();
  });

  it("focuses a matching deep link on entry without stealing focus when props change", () => {
    history.replaceState(null, "", "#transfer");
    const { rerender } = render(<Reader initialId="saves" />);
    expect(screen.getByRole("heading", { name: "Move a save" })).toHaveFocus();
    allTopics().focus();
    rerender(<Reader initialId="saves" title="Updated guide" />);
    expect(allTopics()).toHaveFocus();
  });

  it("keeps embedded section IDs, focus and scrolling local without changing the game's URL", async () => {
    const user = userEvent.setup();
    history.replaceState(null, "", "/game?league=3#transfer");
    const before = location.href;
    const props = {
      topics,
      currentId: "saves",
      homeHref: "/help/",
      onBack: vi.fn(),
      onNavigate: vi.fn(),
      embedded: true,
    };
    render(
      <GameThemeProvider>
        <h2 id="transfer" tabIndex={-1}>
          Game control
        </h2>
        <HelpReader {...props} />
        <HelpReader {...props} />
      </GameThemeProvider>,
    );
    expect(screen.getAllByRole("heading", { name: "Saved games" })[1]).toHaveFocus();
    const sections = screen.getAllByRole("heading", { name: "Move a save" });
    const links = screen.getAllByRole("link", { name: "Move a save" });
    expect(new Set(["transfer", ...sections.map((s) => s.id)]).size).toBe(3);
    for (const [i, section] of sections.entries()) {
      expect(section.closest("section")).toHaveAttribute("aria-labelledby", section.id);
      expect(links[i]).toHaveAttribute("href", "#" + encodeURIComponent(section.id));
      section.scrollIntoView = vi.fn();
      if (i === 0) {
        links[i].focus();
        await user.keyboard("{Enter}");
      } else {
        expect(fireEvent.click(links[i])).toBe(false);
      }
      expect(section).toHaveFocus();
      expect(section.scrollIntoView).toHaveBeenCalledOnce();
      expect(location.href).toBe(before);
    }
    expect(props.onNavigate).not.toHaveBeenCalled();
  });

  it("lets the host retain a controlled search when switching pages", async () => {
    const onQueryChange = vi.fn();
    const props = {
      topics,
      homeHref: "/help/",
      onBack: vi.fn(),
      onNavigate: vi.fn(),
      onQueryChange,
    };
    const { rerender } = render(<HelpReader {...props} query="autosave browser" />, {
      wrapper: GameThemeProvider,
    });
    expect(savedGames()).toBeVisible();
    expect(screen.queryByRole("link", { name: /Manager Mode/ })).toBeNull();
    fireEvent.change(search(), { target: { value: "manager" } });
    expect(onQueryChange).toHaveBeenLastCalledWith("manager");
    expect(search()).toHaveValue("autosave browser");
    rerender(<HelpReader {...props} query="manager" />);
    expect(search()).toHaveValue("manager");
    expect(screen.queryByRole("link", { name: /Saved games/ })).toBeNull();
  });
});
