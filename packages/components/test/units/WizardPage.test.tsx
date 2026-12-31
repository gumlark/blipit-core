import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Advanced,
  AdvancedSeed,
  GameThemeProvider,
  ManagedTeamSelect,
  Steps,
  WizardActions,
  WizardPage,
} from "@gumlark/blipit-components/game";

afterEach(cleanup);
const button = (name: string) => screen.getByRole("button", { name });
const heading = () => screen.getByRole("heading", { level: 1 });
const mount = (ui: React.ReactElement) => render(ui, { wrapper: GameThemeProvider });

describe("WizardPage", () => {
  it("renders one routed page, resets just its scroller and refocuses the heading on a new step", () => {
    const headingRef = React.createRef<HTMLHeadingElement>();
    const page = (position: number) => (
      <WizardPage
        title="New League"
        counter={position + 1 + " of 2"}
        stepKey={position}
        headingRef={headingRef}
        onClose={vi.fn()}
        steps={<Steps steps={["Teams", "Review"]} position={position} />}
        actions={<WizardActions onNext={vi.fn()} />}
      >
        <input aria-label="Name" />
      </WizardPage>
    );
    const { rerender } = mount(page(0));
    expect(screen.getByRole("region", { name: "New League · 1 of 2" })).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(headingRef.current).toBe(heading());
    expect(heading()).toHaveFocus();
    expect(screen.getByRole("list", { name: /step 1 of 2/ })).toBeVisible();
    const scroll = heading().parentElement!.parentElement!;
    scroll.scrollTop = 70;
    const input = screen.getByRole("textbox");
    input.focus();
    rerender(page(0));
    expect(input).toHaveFocus();
    expect(scroll.scrollTop).toBe(70);
    rerender(page(1));
    expect(heading()).toHaveFocus();
    expect(heading()).toHaveAccessibleName("New League · 2 of 2");
    expect(scroll.scrollTop).toBe(0);
    expect(button("Next →")).toBeVisible();
    expect(scroll).not.toContainElement(button("Next →"));
  });

  it("leaves nested escape handling to dialogs, respects blocked close and accepts a custom footer", async () => {
    const close = vi.fn();
    const user = userEvent.setup();
    const view = (blocked: boolean) => (
      <WizardPage
        title="Exhibition"
        stepKey="clubs"
        blocked={blocked}
        onClose={close}
        closeLabel="Leave setup"
        footer={<button>Start game</button>}
      >
        <input aria-label="Draft" onKeyDown={(event) => event.preventDefault()} />
        <div role="dialog" aria-label="Confirm">
          <button>Keep editing</button>
        </div>
      </WizardPage>
    );
    const { rerender } = mount(view(true));
    expect(button("Leave setup")).toBeDisabled();
    await user.keyboard("{Escape}");
    rerender(view(false));
    expect(heading()).toHaveAccessibleName("Exhibition");
    fireEvent.keyDown(button("Keep editing"), { key: "Escape" });
    fireEvent.keyDown(screen.getByLabelText("Draft"), { key: "Escape" });
    expect(close).not.toHaveBeenCalled();
    button("Start game").focus();
    await user.keyboard("{Escape}");
    expect(close).toHaveBeenCalledOnce();
    await user.click(button("Leave setup"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("retains action focus while busy, guards against double submission and permits retries", async () => {
    const user = userEvent.setup();
    const onNext = vi.fn(),
      onBack = vi.fn();
    const props = { onNext, onBack, nextLabel: "Create League" };
    const { rerender } = mount(<WizardActions {...props} backDisabled nextDisabled />);
    const create = button("Create League");
    expect(create).toBeDisabled();
    expect(button("← Back")).toBeDisabled();
    rerender(<WizardActions {...props} />);
    await user.click(create);
    rerender(<WizardActions {...props} busy nextLabel="Creating…" />);
    expect(button("Creating…")).toHaveFocus();
    expect(create).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter} ");
    fireEvent.click(button("← Back"));
    expect(onNext).toHaveBeenCalledOnce();
    expect(onBack).not.toHaveBeenCalled();
    rerender(<WizardActions {...props} />);
    expect(create).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(onNext).toHaveBeenCalledTimes(2);
    await user.click(button("← Back"));
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe("Advanced seed settings", () => {
  it("starts collapsed, keeps native disclosure state and connects the label, hint and validation", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn(),
      onRandomize = vi.fn();
    const seed = (invalid: boolean) => (
      <AdvancedSeed
        value="Wind"
        onChange={onChange}
        onRandomize={onRandomize}
        label="Season seed"
        hint="Replays the same season."
        invalid={invalid}
        describedBy="validation"
        randomizeLabel="Re-roll season seed"
      >
        <p id="validation">Use a short word.</p>
      </AdvancedSeed>
    );
    const { rerender } = mount(seed(false));
    const summary = screen.getByText("Advanced");
    const input = screen.getByLabelText("Season seed");
    expect(input).not.toBeVisible();
    await user.tab();
    expect(summary).toHaveFocus();
    // jsdom does not implement the keyboard activation behavior of a native summary.
    await user.click(summary);
    expect(input).toBeVisible();
    expect(input).toHaveAccessibleDescription("Replays the same season. Use a short word.");
    fireEvent.change(input, { target: { value: "Rain" } });
    expect(onChange).toHaveBeenCalledWith("Rain");
    await user.click(button("Re-roll season seed"));
    expect(onRandomize).toHaveBeenCalledOnce();
    await user.click(summary);
    expect(input).not.toBeVisible();
    rerender(seed(true));
    expect(input).toBeVisible();
    expect(input).toHaveAttribute("aria-invalid", "true");
    rerender(seed(false));
    expect(input).toBeVisible();
  });

  it("exposes host refs for validation and keeps generated seeds read-only", async () => {
    const input = React.createRef<HTMLInputElement>();
    const details = React.createRef<HTMLDetailsElement>();
    const random = vi.fn();
    mount(
      <AdvancedSeed
        label="Generated seed"
        value="Harbor"
        readOnly
        onRandomize={random}
        detailsRef={details}
        inputRef={input}
        disabled
      />,
    );
    expect(details.current?.open).toBe(false);
    details.current!.open = true;
    expect(input.current).toHaveAttribute("readonly");
    expect(input.current).toBeDisabled();
    expect(button("Re-roll")).toBeDisabled();
    expect(random).not.toHaveBeenCalled();
  });

  it("supports a custom advanced section with no required seed or reroll button", async () => {
    mount(
      <Advanced defaultOpen summary="More options">
        <input aria-label="Extra option" />
      </Advanced>,
    );
    expect(screen.getByLabelText("Extra option")).toBeVisible();
    await userEvent.click(screen.getByText("More options"));
    expect(screen.getByLabelText("Extra option")).not.toBeVisible();
  });
});

it("requires a real team or an explicit spectator choice and keeps the selected ID under host control", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const props = {
    options: [
      { value: "watch", label: "Just watch" },
      { value: "club-12", label: "Harbor" },
    ],
    value: "",
    onChange,
    hint: "Choose who to manage.",
    required: true,
  };
  const { rerender } = mount(<ManagedTeamSelect {...props} />);
  const select = screen.getByRole("combobox", { name: "Managed team" });
  expect(select).toHaveAccessibleDescription("Choose who to manage.");
  expect(select).toBeInvalid();
  expect(screen.getByRole("option", { name: "Choose a team or just watch" })).toBeDisabled();
  await user.selectOptions(select, "club-12");
  expect(onChange).toHaveBeenLastCalledWith("club-12");
  rerender(<ManagedTeamSelect {...props} value="club-12" />);
  expect(select).toBeValid();
  await user.selectOptions(select, "watch");
  expect(onChange).toHaveBeenLastCalledWith("watch");
  rerender(<ManagedTeamSelect {...props} value="watch" disabled />);
  expect(select).toBeDisabled();
  expect(select).toHaveDisplayValue("Just watch");
});
