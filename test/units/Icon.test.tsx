import "@testing-library/jest-dom/vitest";
import { afterEach as cleanupAfter } from "vitest";
import { cleanup, render as mount } from "@testing-library/react";
import { GameThemeProvider } from "@gumlark/blipit-components/game";
import * as React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Icon from "@gumlark/blipit-components/game/Icon/index";
import { ICON_SHAPES, type IconName } from "@gumlark/blipit-components/game/Icon/shapes";

const names = Object.keys(ICON_SHAPES) as IconName[];

function render(ui: React.ReactElement) {
  return mount(ui, { wrapper: GameThemeProvider });
}
cleanupAfter(cleanup);
describe("Icon", () => {
  it.each(names)("draws %s, hidden from screen readers", (name) => {
    const { container } = render(<Icon name={name} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.querySelectorAll("path")).toHaveLength(ICON_SHAPES[name].accent ? 2 : 1);
  });

  it("follows the text unless given a size", () => {
    const { container } = render(
      <>
        <Icon name="ball" />
        <Icon name="ball" size={22} />
      </>,
    );
    const [inline, fixed] = container.querySelectorAll("svg");
    expect(getComputedStyle(inline).width).not.toBe("22px");
    expect(getComputedStyle(fixed).width).toBe("22px");
  });
});
