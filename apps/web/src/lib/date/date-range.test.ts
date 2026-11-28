import { afterEach, describe, expect, it, vi } from "vitest";

import {
  calendarDayToIso,
  dateTimeLocalToIso,
  formatDateRangeLabel,
  isoToDateTimeLocal,
  isValidDateRange,
  presetDateRange,
} from "./date-range";

function offsetSuffix(date: Date): string {
  const minutes = -date.getTimezoneOffset();
  const sign = minutes >= 0 ? "+" : "-";

  return `${sign}${String(Math.floor(Math.abs(minutes) / 60)).padStart(2, "0")}:${String(
    Math.abs(minutes) % 60,
  ).padStart(2, "0")}`;
}

const after = "2027-03-01T09:00:00+08:00";
const before = "2027-03-10T09:00:00+08:00";

describe("dateTimeLocalToIso", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the browser wall clock and adds the browser offset", () => {
    const expected = `2027-03-13T20:00:00${offsetSuffix(new Date(2027, 2, 13, 20, 0))}`;

    expect(dateTimeLocalToIso("2027-03-13T20:00")).toBe(expected);
    expect(dateTimeLocalToIso(" 2027-03-13T20:00 ")).toBe(expected);
  });

  it.each([
    [-300, "+05:00"],
    [330, "-05:30"],
    [0, "+00:00"],
  ])("formats a %i minute timezone offset as %s", (offset, suffix) => {
    vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(offset);

    expect(dateTimeLocalToIso("2027-03-13T20:30")).toBe(`2027-03-13T20:30:00${suffix}`);
  });

  it.each(["", "2027-03-13", "not-a-date", "2027-02-30T10:00", "2027-13-01T10:00"])(
    "rejects the malformed local value %s",
    (value) => {
      expect(dateTimeLocalToIso(value)).toBeUndefined();
    },
  );
});

describe("isoToDateTimeLocal", () => {
  it("drops the offset and keeps the browser-local wall clock", () => {
    const local = new Date(2027, 2, 13, 20, 0);
    const iso = `2027-03-13T20:00:00${offsetSuffix(local)}`;

    expect(isoToDateTimeLocal(iso)).toBe("2027-03-13T20:00");
  });

  it("round-trips a local input through both helpers", () => {
    const iso = dateTimeLocalToIso("2027-04-03T19:45");

    expect(iso).toBeDefined();
    expect(isoToDateTimeLocal(iso)).toBe("2027-04-03T19:45");
  });

  it("returns an empty string for missing or invalid values", () => {
    expect(isoToDateTimeLocal(undefined)).toBe("");
    expect(isoToDateTimeLocal("not-a-date")).toBe("");
  });
});

describe("calendarDayToIso", () => {
  it("treats a calendar day as an inclusive start and an exclusive end", () => {
    const start = dateTimeLocalToIso("2027-03-13T00:00")!;
    const exclusiveEnd = dateTimeLocalToIso("2027-03-14T00:00")!;

    expect(calendarDayToIso(new Date(2027, 2, 13))).toBe(start);
    expect(calendarDayToIso(new Date(2027, 2, 13), true)).toBe(exclusiveEnd);
  });

  it("rolls an exclusive end into the next month", () => {
    expect(calendarDayToIso(new Date(2027, 2, 31), true)).toBe(
      dateTimeLocalToIso("2027-04-01T00:00"),
    );
  });
});

describe("presetDateRange", () => {
  it("uses Monday-to-Monday for this week", () => {
    const now = new Date(2027, 2, 17, 12, 0);

    expect(presetDateRange("this-week", now)).toEqual({
      starts_after: dateTimeLocalToIso("2027-03-15T00:00"),
      starts_before: dateTimeLocalToIso("2027-03-22T00:00"),
    });
  });

  it("uses the first of the current and next month for this month", () => {
    const now = new Date(2027, 2, 17, 12, 0);

    expect(presetDateRange("this-month", now)).toEqual({
      starts_after: dateTimeLocalToIso("2027-03-01T00:00"),
      starts_before: dateTimeLocalToIso("2027-04-01T00:00"),
    });
  });
});

describe("isValidDateRange", () => {
  it("accepts open-ended and ordered ranges", () => {
    expect(isValidDateRange({})).toBe(true);
    expect(isValidDateRange({ starts_after: after })).toBe(true);
    expect(isValidDateRange({ starts_before: before })).toBe(true);
    expect(isValidDateRange({ starts_after: after, starts_before: before })).toBe(true);
  });

  it("blocks equal, reversed, and malformed ranges", () => {
    expect(isValidDateRange({ starts_after: after, starts_before: after })).toBe(false);
    expect(isValidDateRange({ starts_after: before, starts_before: after })).toBe(false);
    expect(isValidDateRange({ starts_after: "not-a-date", starts_before: before })).toBe(false);
    expect(isValidDateRange({ starts_after: after, starts_before: "not-a-date" })).toBe(false);
  });
});

describe("formatDateRangeLabel", () => {
  it("labels empty, one-sided, and two-sided ranges", () => {
    expect(formatDateRangeLabel({})).toBe("Any date");
    expect(formatDateRangeLabel({ starts_after: after })).toBe("From Mar 1");
    expect(formatDateRangeLabel({ starts_before: before })).toBe("Until Mar 10");
    expect(formatDateRangeLabel({ starts_after: after, starts_before: before })).toBe(
      `Mar 1 ${String.fromCharCode(8211)} Mar 10`,
    );
  });
});
