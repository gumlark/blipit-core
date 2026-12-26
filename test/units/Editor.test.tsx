import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import {
  GameThemeProvider,
  ChoiceRow,
  SwatchesRow,
  RangeRow,
  tabId,
  useTabs,
} from "@gumlark/blipit-components/game";

afterEach(cleanup);
const tabs = [{ id: "Info" }, { id: "Face" }, { id: "Gear" }];
function Editor({ name }: { name: string }) {
  const [open, onOpen] = React.useState("Info");
  const props = useTabs({ tabs, open, panelId: name, onOpen });
  return (
    <section>
      <div role="tablist" aria-label={name}>
        {tabs.map(({ id }) => (
          <button key={id} {...props(id)}>
            {id}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={name} aria-labelledby={tabId(name, open)}>
        {name}
      </div>
    </section>
  );
}

it("moves one tab stop, wraps and focuses only the requested editor", async () => {
  const user = userEvent.setup();
  render(
    <>
      <Editor name="team" />
      <Editor name="player" />
    </>,
  );
  const group = within(screen.getByRole("tablist", { name: "player" }));
  const tab = (name: string) => group.getByRole("tab", { name });
  await user.click(tab("Info"));
  for (const [key, name] of [
    ["ArrowLeft", "Gear"],
    ["ArrowRight", "Info"],
    ["ArrowRight", "Face"],
    ["End", "Gear"],
    ["Home", "Info"],
  ]) {
    await user.keyboard("{" + key + "}");
    expect(tab(name)).toHaveFocus();
    expect(group.getByRole("tab", { selected: true })).toBe(tab(name));
    expect(group.getAllByRole("tab").filter((el) => el.tabIndex === 0)).toEqual([tab(name)]);
    expect(screen.getByText("player")).toHaveAccessibleName(name);
    expect(screen.getByText("team")).toHaveAccessibleName("Info");
  }
  expect(fireEvent.keyDown(tab("Info"), { key: "ArrowRight", altKey: true })).toBe(true);
  expect(fireEvent.keyDown(tab("Info"), { key: "ArrowDown" })).toBe(true);
  expect(tab("Info")).toHaveFocus();
  await user.click(tab("Gear"));
  expect(tab("Gear")).toHaveAttribute("aria-controls", "player");
  expect(screen.getByText("player")).toHaveAccessibleName("Gear");
});

it("names radio groups, sliders and swatches, reports actual values and distinguishes custom colors", async () => {
  const user = userEvent.setup();
  const choose = vi.fn(),
    slide = vi.fn(),
    paint = vi.fn();
  render(
    <GameThemeProvider>
      <ChoiceRow
        label="Sleeves"
        value="short"
        options={[
          { label: "Short", value: "short" },
          { label: "Long", value: "long" },
        ]}
        onChange={choose}
      />
      <RangeRow
        label="Height"
        value={4}
        min={1}
        max={8}
        step={1}
        describe={(n) => n + " ft"}
        onChange={slide}
      />
      <SwatchesRow
        label="Fabric"
        value="#111111"
        anyColor
        options={[
          { color: "#111111", value: "#111111", label: "Ink" },
          { color: "#ffffff", value: "#ffffff", label: "White" },
        ]}
        onChange={paint}
      />
    </GameThemeProvider>,
  );
  const sleeve = within(screen.getByRole("radiogroup", { name: "Sleeves" }));
  expect(sleeve.getByRole("radio", { name: "Short" })).toBeChecked();
  await user.click(sleeve.getByRole("radio", { name: "Long" }));
  expect(choose).toHaveBeenCalledWith("long");
  const slider = screen.getByRole("slider", { name: "Height" });
  expect(slider).toHaveAttribute("aria-valuetext", "4 ft");
  fireEvent.change(slider, { target: { value: 5 } });
  expect(slide).toHaveBeenCalledWith(5);
  const colors = within(screen.getByRole("group", { name: "Fabric" }));
  expect(colors.getByRole("radio", { name: "Ink" })).toBeChecked();
  await user.click(colors.getByRole("radio", { name: "White" }));
  expect(paint).toHaveBeenCalledWith("#ffffff");
  fireEvent.change(colors.getByLabelText("Fabric, another color"), {
    target: { value: "#112233" },
  });
  expect(paint).toHaveBeenLastCalledWith("#112233");
});
