import type { ReactNode } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { dateTimeLocalToIso, presetDateRange } from "@/lib/date/date-range";

vi.mock("@ticket-booking/ui/components/popover", () => ({
  Popover: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@ticket-booking/ui/components/calendar", () => ({
  Calendar: ({ onSelect }: { onSelect: (range: { from: Date; to: Date } | undefined) => void }) => (
    <div data-slot="calendar">
      <button
        type="button"
        onClick={() => onSelect({ from: new Date(2027, 2, 13), to: new Date(2027, 2, 13) })}
      >
        Pick same day
      </button>
    </div>
  ),
}));

import { DateRange } from "./date-range";

const onChange = vi.fn();

function renderDateRange(value: { starts_after?: string; starts_before?: string } = {}) {
  return render(<DateRange value={value} onChange={onChange} labelId="browse-date-label" />);
}

describe("DateRange", () => {
  beforeEach(() => {
    onChange.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 2, 17, 12, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the current summary and all presets in the popover", () => {
    const { container } = renderDateRange({
      starts_after: "2027-03-01T09:00:00+08:00",
      starts_before: "2027-04-01T09:00:00+08:00",
    });

    expect(container.querySelector('[data-slot="date-range"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="calendar"]')).not.toBeNull();
    expect(container.textContent).toContain("Mar 1");
    expect(container.textContent).toContain("Apr 1");
    expect(screen.getByRole("button", { name: "Any" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "This week" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "This month" })).toBeTruthy();
  });

  it("applies the week and month presets immediately", () => {
    renderDateRange();

    fireEvent.click(screen.getByRole("button", { name: "This week" }));
    expect(onChange).toHaveBeenLastCalledWith(presetDateRange("this-week"));

    fireEvent.click(screen.getByRole("button", { name: "This month" }));
    expect(onChange).toHaveBeenLastCalledWith(presetDateRange("this-month"));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("clears the range with the Any preset", () => {
    renderDateRange({ starts_after: dateTimeLocalToIso("2027-03-01T00:00") });

    fireEvent.click(screen.getByRole("button", { name: "Any" }));

    expect(onChange).toHaveBeenCalledWith({});
  });

  it("applies custom datetime-local inputs as offset-qualified ISO strings", () => {
    renderDateRange();
    const start = dateTimeLocalToIso("2027-04-01T09:30")!;
    const end = dateTimeLocalToIso("2027-04-03T18:15")!;

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2027-04-01T09:30" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2027-04-03T18:15" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply dates" }));

    expect(onChange).toHaveBeenCalledWith({ starts_after: start, starts_before: end });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("blocks an invalid custom range without calling onChange", () => {
    renderDateRange();

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2027-04-03T18:15" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2027-04-01T09:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply dates" }));

    expect(screen.getByRole("alert").textContent).toBe("End date must be after start date.");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("uses the exclusive end of a calendar day when Apply is pressed", () => {
    renderDateRange();

    fireEvent.click(screen.getByRole("button", { name: "Pick same day" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply dates" }));

    expect(onChange).toHaveBeenCalledWith({
      starts_after: dateTimeLocalToIso("2027-03-13T00:00"),
      starts_before: dateTimeLocalToIso("2027-03-14T00:00"),
    });
  });
});
