import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameThemeProvider } from "@gumlark/blipit-components/game";
import {
  LookControls,
  useLookControls,
  type LookOptions,
} from "../../packages/components/src/LookControls/index.js";

afterEach(cleanup);
function Preview(props: LookOptions<"waist">) {
  const controls = useLookControls(props);
  return (
    <GameThemeProvider>
      <div {...controls.surfaceProps}>
        <canvas />
      </div>
      <LookControls controls={controls} className="custom-toolbar" />
      <input aria-label="Team" />
    </GameThemeProvider>
  );
}
const button = (name: string) => screen.getByRole("button", { name });
const surface = () => screen.getByTestId("look-surface");
const zoom = () => Number(surface().dataset.zoom);
const turn = () => Number(surface().dataset.turn);
const key = (key: string, modifiers = {}) => fireEvent.keyDown(surface(), { key, ...modifiers });

describe("preview controls", () => {
  it("keeps one view for all six buttons and retains focus at zoom limits", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    render(<Preview maxZoom={1.25} onReset={reset} label="Player model" />);
    expect(surface()).toHaveAccessibleName("Player model");
    expect(screen.getByRole("group", { name: "Preview controls" })).toHaveClass("custom-toolbar");
    expect(screen.getAllByRole("button")).toHaveLength(6);
    await user.click(button("Turn right"));
    expect(turn()).toBeCloseTo(Math.PI / 4);
    await user.click(button("Turn left"));
    expect(turn()).toBe(0);
    const more = button("Zoom in");
    await user.click(more);
    expect(more).toHaveFocus();
    expect(more).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter}");
    expect(zoom()).toBe(1.25);
    await user.click(button("Zoom out"));
    expect(zoom()).toBe(1);
    expect(button("Zoom out")).toHaveFocus();
    await user.click(more);
    const frame = button("Zoom in on face");
    await user.click(frame);
    expect(button("Show full uniform")).toBe(frame);
    expect(frame).toHaveFocus();
    expect(surface().dataset.focus).toBe("head");
    expect(zoom()).toBe(1);
    await user.click(button("Turn left"));
    await user.click(more);
    await user.click(button("Reset view"));
    expect([zoom(), turn(), surface().dataset.focus]).toEqual([1, 0, "full"]);
    expect(reset).toHaveBeenCalledOnce();
  });

  it("supports controlled sport-specific frames and resets to the requested preset", () => {
    const onFocusChange = vi.fn();
    const { rerender } = render(
      <Preview initialFocus="waist" focus="waist" onFocusChange={onFocusChange} />,
    );
    fireEvent.click(button("Show full uniform"));
    expect(onFocusChange).toHaveBeenLastCalledWith("full");
    expect(surface().dataset.focus).toBe("waist");
    rerender(<Preview initialFocus="waist" focus="full" onFocusChange={onFocusChange} />);
    key("Home");
    expect(onFocusChange).toHaveBeenLastCalledWith("waist");
  });

  it("leaves vertical arrows to the page and turns by the same steps as the buttons", () => {
    const parentKey = vi.fn();
    render(
      <div onKeyDown={parentKey}>
        <Preview />
      </div>,
    );
    surface().focus();
    key("+");
    for (const arrow of ["ArrowUp", "ArrowDown"]) {
      expect(key(arrow)).toBe(true);
      expect([zoom(), turn()]).toEqual([1.25, 0]);
    }
    for (const direction of ["Left", "Right"]) {
      key("Home");
      fireEvent.click(button("Turn " + direction.toLowerCase()));
      const angle = turn();
      key("Home");
      expect(key("Arrow" + direction)).toBe(false);
      expect(turn()).toBe(angle);
    }
    expect(parentKey).toHaveBeenCalledTimes(2);
  });

  it("handles plain keys only on the surface and keeps browser shortcuts", () => {
    render(<Preview />);
    surface().focus();
    expect(key("ArrowLeft")).toBe(false);
    expect(turn()).toBeCloseTo(-Math.PI / 4);
    key("ArrowRight");
    expect(turn()).toBe(0);
    key("+");
    key("=");
    expect(zoom()).toBeCloseTo(1.25 ** 2);
    key("-");
    expect(zoom()).toBe(1.25);
    for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
      for (const shortcut of ["+", "=", "-", "0", "ArrowLeft"]) {
        expect(key(shortcut, { [modifier]: true })).toBe(true);
      }
    }
    expect(key("Tab")).toBe(true);
    expect(key("Escape")).toBe(true);
    expect([zoom(), turn()]).toEqual([1.25, 0]);
    expect(surface()).toHaveFocus();
    key("0");
    expect(zoom()).toBe(1);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "+" });
    expect(zoom()).toBe(1);
  });

  it("handles wheel only on the focused preview and removes handlers on unmount", () => {
    const { unmount } = render(
      <React.StrictMode>
        <Preview />
      </React.StrictMode>,
    );
    const node = surface();
    const wheel = (args = {}) => fireEvent.wheel(node, { deltaY: -100, cancelable: true, ...args });
    expect(wheel()).toBe(true);
    node.focus();
    expect(wheel({ ctrlKey: true })).toBe(true);
    expect(wheel({ metaKey: true })).toBe(true);
    expect(wheel({ altKey: true })).toBe(true);
    expect(wheel({ shiftKey: true })).toBe(true);
    expect(zoom()).toBe(1);
    expect(wheel()).toBe(false);
    expect(zoom()).toBeCloseTo(Math.exp(0.12));
    unmount();
    expect(wheel()).toBe(true);
  });

  it("drags after tap tolerance, captures pointers, pinches without turning and handles cancellation", () => {
    render(<Preview minZoom={0.75} maxZoom={1.85} />);
    const node = surface();
    const capture = vi.fn();
    node.setPointerCapture = capture;
    Object.defineProperty(node, "clientWidth", { value: 200 });
    const finger = (pointerId: number, clientX: number) => ({
      pointerId,
      clientX,
      clientY: 0,
      pointerType: "touch",
      button: 0,
    });
    fireEvent.pointerDown(node, finger(1, 0));
    expect(capture).toHaveBeenCalledWith(1);
    fireEvent.pointerMove(node, finger(1, 4));
    expect(turn()).toBe(0);
    fireEvent.pointerMove(node, finger(1, 50));
    expect(turn()).toBeCloseTo(Math.PI / 4);
    fireEvent.pointerDown(node, finger(2, 100));
    fireEvent.pointerMove(node, finger(2, 125));
    expect(zoom()).toBe(1.5);
    fireEvent.pointerMove(node, finger(2, 220));
    expect(zoom()).toBe(1.85);
    fireEvent.pointerMove(node, finger(2, 60));
    expect(zoom()).toBe(0.75);
    expect(turn()).toBeCloseTo(Math.PI / 4);
    fireEvent.pointerCancel(node, finger(2, 60));
    fireEvent.pointerMove(node, finger(2, 200));
    fireEvent.pointerMove(node, finger(1, 0));
    expect(turn()).toBe(0);
    fireEvent.lostPointerCapture(node, finger(1, 0));
    fireEvent.pointerMove(node, finger(1, 100));
    expect([zoom(), turn()]).toEqual([0.75, 0]);
  });

  it("releases gesture ownership on fallback, including a partially completed drag", () => {
    const { rerender } = render(<Preview />);
    const node = surface();
    fireEvent.pointerDown(node, { pointerId: 5, button: 0, clientX: 40 });
    rerender(<Preview disabled />);
    expect(node).not.toHaveAttribute("tabindex");
    expect(node.style.touchAction).not.toBe("none");
    expect(button("Turn left")).toBeDisabled();
    expect(key("+")).toBe(true);
    expect(fireEvent.wheel(node, { cancelable: true, deltaY: -100 })).toBe(true);
    rerender(<Preview />);
    fireEvent.pointerMove(node, { pointerId: 5, clientX: 80 });
    expect([zoom(), turn()]).toEqual([1, 0]);
  });
});
