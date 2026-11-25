import { describe, expect, expectTypeOf, it } from "vitest";

import {
  formatAnnouncementDate,
  formatDateStamp,
  formatEventDateTime,
  formatPrice,
  formatRowDate,
} from "./format";

const now = new Date("2026-11-18T12:00:00Z");

describe("formatDateStamp", () => {
  it("splits the weekday from the month and day", () => {
    expect(formatDateStamp("2027-03-13T20:00:00-05:00", "America/New_York")).toEqual({
      weekday: "Sat",
      monthDay: "Mar 13",
    });
  });

  it("formats in the venue time zone rather than the machine zone", () => {
    expect(formatDateStamp("2027-03-14T05:30:00Z", "America/New_York")).toEqual({
      weekday: "Sun",
      monthDay: "Mar 14",
    });
    expect(formatDateStamp("2027-03-14T05:30:00Z", "America/Los_Angeles")).toEqual({
      weekday: "Sat",
      monthDay: "Mar 13",
    });
  });
});

describe("date helper signatures", () => {
  it("requires an explicit reference date", () => {
    expectTypeOf(formatRowDate).parameters.toEqualTypeOf<[string | Date, string, Date]>();
    expectTypeOf(formatAnnouncementDate).parameters.toEqualTypeOf<[string | Date, string, Date]>();
  });
});

describe("formatRowDate", () => {
  it("prints the weekday, month, and day", () => {
    expect(formatRowDate("2027-03-13T20:00:00-05:00", "America/New_York", now)).toBe("Sat, Mar 13");
  });

  it("adds the year only when the event is more than 12 months away", () => {
    expect(formatRowDate("2027-05-02T15:00:00-04:00", "America/New_York", now)).toBe("Sun, May 2");
    expect(
      formatRowDate("2027-05-02T15:00:00-04:00", "America/New_York", new Date("2025-11-18")),
    ).toBe("Sun, May 2, 2027");
  });

  it("keeps the venue zone for dates near midnight", () => {
    expect(formatRowDate("2027-03-14T05:30:00Z", "America/New_York", now)).toBe("Sun, Mar 14");
    expect(formatRowDate("2027-03-14T05:30:00Z", "America/Los_Angeles", now)).toBe("Sat, Mar 13");
  });
});

describe("formatAnnouncementDate", () => {
  it("uses the row date format on cards", () => {
    expect(formatAnnouncementDate("2027-04-03T21:00:00-04:00", "America/New_York", now)).toBe(
      "Sat, Apr 3",
    );
  });

  it("applies the same 12-month year rule", () => {
    expect(
      formatAnnouncementDate(
        "2027-04-03T21:00:00-04:00",
        "America/New_York",
        new Date("2025-01-01"),
      ),
    ).toBe("Sat, Apr 3, 2027");
  });
});

describe("formatEventDateTime", () => {
  it("renders the hero caption with the venue abbreviation", () => {
    expect(formatEventDateTime("2027-03-13T20:00:00-05:00", "America/New_York")).toBe(
      "Sat, Mar 13, 8:00 PM ET",
    );
  });
});

describe("formatPrice", () => {
  it("drops cents for whole-dollar prices", () => {
    expect(formatPrice(6400)).toBe("$64");
    expect(formatPrice(0)).toBe("$0");
  });

  it("shows cents when the amount is not a whole dollar", () => {
    expect(formatPrice(12850)).toBe("$128.50");
  });

  it("shows exact cents for totals when asked", () => {
    expect(formatPrice(12800, "USD", { alwaysShowCents: true })).toBe("$128.00");
  });

  it("returns plain strings ready for tabular figures", () => {
    expect(formatPrice(134500)).toBe("$1,345");
    expect(formatPrice(134500)).not.toContain("\u00a0");
  });

  it("reads TWD minor values as whole dollars", () => {
    expect(formatPrice(6400, "TWD")).toBe("NT$6,400");
    expect(formatPrice(12850, "TWD")).toBe("NT$12,850");
  });

  it("does not force cents for TWD even when asked", () => {
    expect(formatPrice(12800, "TWD", { alwaysShowCents: true })).toBe("NT$12,800");
  });

  it("reads JPY minor values as whole yen", () => {
    expect(formatPrice(6400, "JPY")).toBe("¥6,400");
  });

  it("keeps two-decimal minor units for EUR", () => {
    expect(formatPrice(4250, "EUR")).toBe("€42.50");
  });

  it("reads KWD minor values with three fraction digits", () => {
    expect(formatPrice(1234, "KWD").replace(/\s/g, " ")).toBe("KWD 1.234");
  });

  it("rejects an invalid currency code with a RangeError", () => {
    expect(() => formatPrice(1234, "NOPE")).toThrow(RangeError);
  });
});
