import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BackupPanel,
  type BackupPanelProps,
} from "@gumlark/blipit-components/game/BackupPanel/index";

afterEach(cleanup);
function setup() {
  return {
    instructions: "Close other windows.",
    fileLabel: "Open a Legends backup (.blipit)",
    fileRef: React.createRef<HTMLInputElement>(),
    downloadRef: React.createRef<HTMLAnchorElement>(),
    reviewRef: React.createRef<HTMLHeadingElement>(),
    onPrepare: vi.fn(),
    onChoose: vi.fn(),
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
  } satisfies BackupPanelProps;
}
const review = {
  label: "Legends · Full progress",
  created: "Yesterday",
  summary: "Two teams",
  warning: "Only open a backup you trust.",
};
const button = (name: string) => screen.getByRole("button", { name });

describe("BackupPanel", () => {
  it("leaves downloads, refs and optional destination links under host control", async () => {
    const user = userEvent.setup();
    const props = setup();
    const { rerender } = render(
      <BackupPanel {...props}>
        <a href="/recover/">Open the new game</a>
      </BackupPanel>,
    );
    expect(screen.getByRole("region", { name: "Use a backup file" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Open the new game" })).toHaveAttribute(
      "href",
      "/recover/",
    );
    expect(screen.queryByRole("link", { name: "Download backup" })).toBeNull();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(props.onPrepare).toHaveBeenCalledOnce();
    const download = { href: "blob:sample", filename: "Example.blipit" };
    rerender(<BackupPanel {...props} download={download} />);
    const link = screen.getByRole("link", { name: "Download backup" });
    expect(props.downloadRef.current).toBe(link);
    expect(link).toHaveAttribute("download", download.filename);
    expect(link).toHaveAttribute("href", download.href);
    await user.tab();
    expect(link).toHaveFocus();
  });

  it("returns a File once per choice and allows the same file to be retried", async () => {
    const user = userEvent.setup();
    const props = setup();
    render(<BackupPanel {...props} />);
    const input = screen.getByLabelText(props.fileLabel);
    expect(props.fileRef.current).toBe(input);
    expect(input).toHaveAttribute("accept", ".blipit");
    const file = new File(["example"], "backup.blipit");
    fireEvent.change(input, { target: { files: [] } });
    expect(props.onChoose).not.toHaveBeenCalled();
    for (const count of [1, 2]) {
      await user.upload(input, file);
      expect(props.onChoose).toHaveBeenCalledTimes(count);
      expect(props.onChoose).toHaveBeenLastCalledWith(file);
      expect(input).toHaveValue("");
    }
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("blocks repeat actions while busy and keeps keyboard focus after a failed prepare", async () => {
    const user = userEvent.setup();
    const props = setup();
    const { rerender } = render(<BackupPanel {...props} />);
    const prepare = button("Prepare backup");
    prepare.focus();
    rerender(<BackupPanel {...props} busy />);
    expect(prepare).toHaveFocus();
    expect(prepare).toHaveAttribute("aria-disabled", "true");
    await user.keyboard("{Enter} ");
    const input = screen.getByLabelText(props.fileLabel);
    expect(fireEvent.click(input)).toBe(false);
    fireEvent.change(input, { target: { files: [new File([], "retry.blipit")] } });
    expect(props.onPrepare).not.toHaveBeenCalled();
    expect(props.onChoose).not.toHaveBeenCalled();
    rerender(<BackupPanel {...props} />);
    expect(prepare).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(props.onPrepare).toHaveBeenCalledOnce();
  });

  it("reviews without writing, keeps focus while confirming and allows cancellation on retry", async () => {
    const user = userEvent.setup();
    const props = setup();
    const { rerender } = render(<BackupPanel {...props} review={review} />);
    expect(screen.queryByLabelText(props.fileLabel)).toBeNull();
    expect(props.reviewRef.current).toBe(
      screen.getByRole("heading", { name: "Check your backup" }),
    );
    for (const text of Object.values(review)) expect(screen.getByText(text)).toBeVisible();
    expect(props.onConfirm).not.toHaveBeenCalled();
    props.reviewRef.current?.focus();
    await user.tab();
    const confirm = button("Use this copy");
    expect(confirm).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(props.onConfirm).toHaveBeenCalledOnce();
    rerender(<BackupPanel {...props} busy review={review} />);
    expect(confirm).toHaveFocus();
    await user.keyboard("{Enter}");
    fireEvent.click(button("Cancel"));
    expect(props.onConfirm).toHaveBeenCalledOnce();
    expect(props.onCancel).not.toHaveBeenCalled();
    rerender(<BackupPanel {...props} review={review} />);
    expect(confirm).toHaveFocus();
    await user.tab();
    await user.keyboard("{Enter}");
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("requires the host's acknowledgement when supplied and never checks it automatically", async () => {
    const user = userEvent.setup();
    const props = setup();
    const state = {
      ...review,
      acknowledgement: "I checked this copy.",
      acknowledged: false,
      onAcknowledge: vi.fn(),
    };
    const { rerender } = render(<BackupPanel {...props} review={state} />);
    const confirm = button("Use this copy");
    const check = screen.getByRole("checkbox", { name: state.acknowledgement });
    expect(check).not.toBeChecked();
    await user.click(confirm);
    expect(props.onConfirm).not.toHaveBeenCalled();
    await user.click(check);
    expect(state.onAcknowledge).toHaveBeenCalledWith(true);
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    rerender(<BackupPanel {...props} review={{ ...state, acknowledged: true }} />);
    expect(check).toBeChecked();
    await user.click(confirm);
    expect(props.onConfirm).toHaveBeenCalledOnce();
    rerender(<BackupPanel {...props} busy review={{ ...state, acknowledged: true }} />);
    await user.click(check);
    expect(state.onAcknowledge).toHaveBeenCalledOnce();
  });
});
