import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Calendar } from "@ticket-booking/ui/components/calendar";

const rangeStart = new Date(2026, 10, 1);
const rangeEnd = new Date(2026, 10, 30);
const middleSundayDays = [8, 15, 22, 29] as const;

const brandInkFillRules = [
  "data-[range-start=true]:bg-brand-ink",
  "data-[range-end=true]:bg-brand-ink",
  "data-[selected-single=true]:bg-brand-ink",
] as const;

const paperTextRules = [
  "data-[range-start=true]:text-paper",
  "data-[range-end=true]:text-paper",
  "data-[selected-single=true]:text-paper",
] as const;

function isoDate(day: number): string {
  return `2026-11-${String(day).padStart(2, "0")}`;
}

function getDayCell(container: HTMLElement, date: string): HTMLElement {
  const cell = container.querySelector<HTMLElement>(`td[data-day="${date}"]`);

  if (!cell) {
    throw new Error(`Could not find calendar day cell ${date}`);
  }

  return cell;
}

function getDayButton(container: HTMLElement, date: string): HTMLButtonElement {
  const button = getDayCell(container, date).querySelector<HTMLButtonElement>("button");

  if (!button) {
    throw new Error(`Could not find calendar day button ${date}`);
  }

  return button;
}

function expectOnlyConditionalFillRules(button: HTMLButtonElement): void {
  const classes = Array.from(button.classList);

  expect(classes.filter((name) => name.includes("bg-brand-ink")).sort()).toEqual(
    [...brandInkFillRules].sort(),
  );
  expect(classes.filter((name) => name.includes("text-paper")).sort()).toEqual(
    [...paperTextRules].sort(),
  );
}

describe("Calendar selection fill", () => {
  it.each([false, true])(
    "does not fill selected week-start range middles (showWeekNumber=%s)",
    (showWeekNumber) => {
      const { container } = render(
        <Calendar
          mode="range"
          defaultMonth={rangeStart}
          selected={{ from: rangeStart, to: rangeEnd }}
          showWeekNumber={showWeekNumber}
        />,
      );

      for (const day of middleSundayDays) {
        const cell = getDayCell(container, isoDate(day));

        expect(cell.getAttribute("data-selected")).toBe("true");
        expect(cell.classList.contains("rdp-range_middle")).toBe(true);
        expect(cell.classList.contains("bg-concrete")).toBe(true);
        expect(cell.className).not.toContain("bg-brand-ink");
        expect(cell.className).not.toMatch(/first-child|nth-child/);
      }
    },
  );

  it("fills only range endpoints and keeps range middles readable", () => {
    const { container } = render(
      <Calendar
        mode="range"
        defaultMonth={rangeStart}
        selected={{ from: rangeStart, to: rangeEnd }}
      />,
    );

    const start = getDayButton(container, isoDate(1));
    const middle = getDayButton(container, isoDate(15));
    const end = getDayButton(container, isoDate(30));

    expect(start.getAttribute("data-range-start")).toBe("true");
    expect(end.getAttribute("data-range-end")).toBe("true");
    expect(start.className).toContain("data-[range-start=true]:bg-brand-ink");
    expect(start.className).toContain("data-[range-start=true]:text-paper");
    expect(end.className).toContain("data-[range-end=true]:bg-brand-ink");
    expect(end.className).toContain("data-[range-end=true]:text-paper");

    expect(middle.getAttribute("data-range-middle")).toBe("true");
    expect(middle.getAttribute("data-range-start")).toBe("false");
    expect(middle.getAttribute("data-range-end")).toBe("false");
    expect(middle.getAttribute("data-selected-single")).toBe("false");
    expect(middle.className).toContain("data-[range-middle=true]:bg-concrete");
    expect(middle.classList.contains("text-brand-ink")).toBe(true);
    expect(middle.classList.contains("text-paper")).toBe(false);
    expect(middle.classList.contains("bg-brand-ink")).toBe(false);

    for (const button of [start, middle, end]) {
      expectOnlyConditionalFillRules(button);
    }
  });

  it("fills a single selected date with brand ink and paper text", () => {
    const selectedDate = new Date(2026, 10, 15);
    const { container } = render(
      <Calendar mode="single" defaultMonth={rangeStart} selected={selectedDate} />,
    );

    const selected = getDayButton(container, isoDate(15));

    expect(selected.getAttribute("data-selected-single")).toBe("true");
    expect(selected.getAttribute("data-range-start")).not.toBe("true");
    expect(selected.getAttribute("data-range-end")).not.toBe("true");
    expect(selected.getAttribute("data-range-middle")).not.toBe("true");
    expect(selected.className).toContain("data-[selected-single=true]:bg-brand-ink");
    expect(selected.className).toContain("data-[selected-single=true]:text-paper");

    expectOnlyConditionalFillRules(selected);
  });
});
