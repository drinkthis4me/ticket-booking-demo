import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@ticket-booking/ui/components/select", async () => import("@/test/mocks/select"));

import { SortControls } from "./sort-controls";

function chooseSelectOption(trigger: HTMLElement, optionName: string): void {
  fireEvent.click(trigger);

  const root = trigger.closest('[data-slot="select"]');

  if (!(root instanceof HTMLElement)) {
    throw new Error("Select trigger is not inside a mocked Select root");
  }

  fireEvent.click(within(root).getByRole("option", { name: optionName }));
}

function renderSortControls(value = "upcoming") {
  const onChange = vi.fn();

  render(<SortControls value={value} onChange={onChange} />);

  return onChange;
}

describe("SortControls", () => {
  it("exposes every sort choice through the Select popup", () => {
    renderSortControls();

    expect(document.querySelector("select")).toBeNull();

    fireEvent.click(screen.getByLabelText("Sort"));

    for (const label of ["Date", "Title", "Price", "Recently announced"]) {
      expect(screen.getByRole("option", { name: label })).toBeTruthy();
    }
  });

  it("passes the selected sort value through onChange", () => {
    const onChange = renderSortControls();

    chooseSelectOption(screen.getByLabelText("Sort"), "Title");
    expect(onChange).toHaveBeenLastCalledWith("title");

    chooseSelectOption(screen.getByLabelText("Sort"), "Recently announced");
    expect(onChange).toHaveBeenLastCalledWith("-recently_announced");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("marks the controlled value as selected", () => {
    renderSortControls("price");

    fireEvent.click(screen.getByLabelText("Sort"));

    expect(screen.getByRole("option", { name: "Price" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(screen.getByRole("option", { name: "Date" }).getAttribute("aria-selected")).toBe(
      "false",
    );
  });
});
