import { describe, expect, it } from "vitest";

import { makeEventDetail, makeEventSection } from "@/test/fixtures/event-detail";

import {
  eventMetaDescription,
  formatAgeLine,
  formatDetailDate,
  formatDetailTime,
  formatDoorAndAgeLine,
  formatSaleDate,
  formatVenueCity,
  sectionAvailabilityLabel,
} from "./format-event-detail";

const TIME_ZONE = "America/New_York";

describe("formatDetailDate", () => {
  it("renders the long signature date and time in the venue time zone", () => {
    expect(formatDetailDate("2027-03-13T20:00:00-05:00", TIME_ZONE)).toBe(
      "Saturday, March 13, 2027, 8:00 PM ET",
    );
  });

  it("accepts a Date value as well as an ISO string", () => {
    expect(formatDetailDate(new Date("2027-03-13T20:00:00-05:00"), TIME_ZONE)).toBe(
      "Saturday, March 13, 2027, 8:00 PM ET",
    );
  });
});

describe("formatDetailTime", () => {
  it("renders the clock time in the venue time zone", () => {
    expect(formatDetailTime("2027-03-13T19:00:00-05:00", TIME_ZONE)).toBe("7:00 PM");
  });
});

describe("formatSaleDate", () => {
  it("renders the compact on-sale stamp with the venue abbreviation", () => {
    expect(formatSaleDate("2027-02-01T10:00:00-05:00", TIME_ZONE)).toBe("Feb 1, 10:00 AM ET");
  });
});

describe("formatVenueCity", () => {
  it("joins the city and region", () => {
    expect(formatVenueCity({ city: "Washington", region: "DC" })).toBe("Washington, DC");
  });

  it("omits a missing or blank region", () => {
    expect(formatVenueCity({ city: "Washington" })).toBe("Washington");
    expect(formatVenueCity({ city: "Washington", region: "" })).toBe("Washington");
  });
});

describe("formatAgeLine", () => {
  it("falls back to All ages without a published minimum", () => {
    expect(formatAgeLine()).toBe("All ages");
    expect(formatAgeLine(undefined)).toBe("All ages");
  });

  it("renders the published minimum age", () => {
    expect(formatAgeLine(21)).toBe("21+");
  });
});

describe("formatDoorAndAgeLine", () => {
  it("joins doors and the age line with a period and always ends with one", () => {
    expect(formatDoorAndAgeLine(makeEventDetail())).toBe("Doors 7:00 PM. 21+.");
  });

  it("renders the age line alone when there are no doors", () => {
    expect(formatDoorAndAgeLine(makeEventDetail({ doorsAt: undefined }))).toBe("21+.");
  });

  it("renders doors with All ages when no minimum age is published", () => {
    expect(
      formatDoorAndAgeLine(makeEventDetail({ doorsAt: undefined, minimumAge: undefined })),
    ).toBe("All ages.");

    expect(formatDoorAndAgeLine(makeEventDetail({ minimumAge: undefined }))).toBe(
      "Doors 7:00 PM. All ages.",
    );
  });
});

describe("sectionAvailabilityLabel", () => {
  it("uses the remaining count, including for low availability", () => {
    expect(
      sectionAvailabilityLabel(makeEventSection(0, { availability: "low", remainingCount: 12 })),
    ).toEqual({ kind: "count", label: "12 left", remaining: 12 });

    expect(
      sectionAvailabilityLabel(
        makeEventSection(0, { availability: "available", remainingCount: 5 }),
      ),
    ).toEqual({ kind: "count", label: "5 left", remaining: 5 });

    expect(
      sectionAvailabilityLabel(
        makeEventSection(0, { availability: "not_available", remainingCount: 3 }),
      ),
    ).toEqual({ kind: "count", label: "3 left", remaining: 3 });
  });

  it("keeps the sold out status ahead of a stray remaining count", () => {
    expect(
      sectionAvailabilityLabel(
        makeEventSection(0, { availability: "sold_out", remainingCount: 4 }),
      ),
    ).toEqual({ kind: "status", variant: "sold_out", label: "Sold out" });
  });

  it("keeps temporarily unavailable ahead of a stray remaining count", () => {
    expect(
      sectionAvailabilityLabel(
        makeEventSection(0, { availability: "temporarily_unavailable", remainingCount: 4 }),
      ),
    ).toEqual({
      kind: "status",
      variant: "temporarily_unavailable",
      label: "Temporarily unavailable",
    });
  });

  it("maps the remaining availability states", () => {
    expect(sectionAvailabilityLabel(makeEventSection(0, { availability: "low" }))).toEqual({
      kind: "status",
      variant: "low",
      label: "Low availability",
    });

    expect(
      sectionAvailabilityLabel(makeEventSection(0, { availability: "not_available" })),
    ).toEqual({ kind: "status", variant: "not_available", label: "Not available" });

    expect(sectionAvailabilityLabel(makeEventSection(0, { availability: "available" }))).toEqual({
      kind: "status",
      variant: "available",
      label: "Available",
    });
  });
});

describe("eventMetaDescription", () => {
  it("returns the trimmed DTO description when it fits", () => {
    expect(eventMetaDescription(makeEventDetail({ description: "  A short show.  " }))).toBe(
      "A short show.",
    );
  });

  it("falls back to the title, venue, and city when the description is blank", () => {
    expect(eventMetaDescription(makeEventDetail({ description: "   " }))).toBe(
      "Mira Sol: Night Bloom Tour at Meridian Theatre in Washington, DC.",
    );
  });

  it("leaves a description of exactly 160 characters untouched", () => {
    const description = "b".repeat(160);

    expect(eventMetaDescription(makeEventDetail({ description }))).toBe(description);
  });

  it("caps a longer description at 160 characters with an ellipsis", () => {
    const result = eventMetaDescription(makeEventDetail({ description: "a".repeat(200) }));

    expect(result).toBe(`${"a".repeat(157)}...`);
    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith("...")).toBe(true);
  });
});
