/* global document */
import { expect, it, vi } from "vitest";
import { bindConsent, consentMarkup } from "../../packages/components/consent.js";

it.each([
  ["Close", "no"],
  ["OK", "yes"],
  ["No thanks", "no"],
  ["Don’t count me", "off"],
])("handles %s once, then unbinds", (label, expected) => {
  const root = document.createElement("div");
  root.innerHTML = consentMarkup({ mode: "counts" });
  const answer = vi.fn();
  const dispose = bindConsent(root, answer);
  const details = root.querySelector("button[aria-controls]");
  details.click();
  expect(details.getAttribute("aria-expanded")).toBe("true");
  expect(root.querySelector("#recording-counts").hidden).toBe(false);
  expect(answer).not.toHaveBeenCalled();
  const button = [...root.querySelectorAll("button")].find(
    (el) => (el.getAttribute("aria-label") ?? el.textContent) === label,
  );
  button.click();
  dispose();
  button.click();
  expect(answer).toHaveBeenCalledTimes(1);
  expect(answer).toHaveBeenCalledWith(expected);
});

it("distinguishes the recording request and preview from counts", () => {
  expect(consentMarkup()).toContain("Can we count");
  expect(consentMarkup()).not.toContain("Can we record");
  expect(consentMarkup({ mode: "recording" })).toContain("Can we record");
  expect(consentMarkup({ preview: true })).toContain("Preview only");
});
