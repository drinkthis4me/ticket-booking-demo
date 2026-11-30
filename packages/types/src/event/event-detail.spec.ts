import { describe, expect, it } from "vitest";
import { eventDetailSchema } from "./event-detail";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const VENUE_ID = "22222222-2222-4222-8222-222222222222";
const SECTION_ID = "33333333-3333-4333-8333-333333333333";

type DetailInput = Record<string, unknown>;

function makeDetail(overrides: DetailInput = {}): DetailInput {
  return {
    id: EVENT_ID,
    slug: "jazz-night",
    title: "Jazz Night",
    description: "Live jazz in the city.",
    category: { slug: "concerts", name: "Concerts", eventCount: 6 },
    eventLifecycle: "upcoming",
    startsAt: "2026-07-01T10:00:00.000Z",
    timeZone: "Asia/Taipei",
    venue: {
      id: VENUE_ID,
      slug: "taipei-hall",
      name: "Taipei Hall",
      address: "1 Taipei Ave",
      city: "Taipei",
    },
    images: { cover: { src: "https://cdn.example/jazz.jpg", alt: "Jazz Night poster" } },
    ticketing: {
      availability: "available",
      currencyCode: "TWD",
      minTicketsPerOrder: 1,
      maxTicketsPerOrder: 8,
      waitlistEnabled: false,
      reminderEnabled: false,
    },
    sections: [],
    ...overrides,
  };
}

function parseDetail(overrides: DetailInput = {}) {
  return eventDetailSchema.parse(makeDetail(overrides));
}

describe("eventDetailSchema", () => {
  it("accepts the required detail shape and omits optional fields", () => {
    const detail = parseDetail();

    expect(detail.id).toBe(EVENT_ID);
    expect(detail.eventLifecycle).toBe("upcoming");
    expect(detail.subtitle).toBeUndefined();
    expect(detail.endsAt).toBeUndefined();
    expect(detail.doorsAt).toBeUndefined();
    expect(detail.minimumAge).toBeUndefined();
    expect(detail.statusNotice).toBeUndefined();
    expect(detail.venue.region).toBeUndefined();
    expect(detail.venue.postalCode).toBeUndefined();
    expect(detail.venue.mapUrl).toBeUndefined();
    expect(detail.venue.transitNote).toBeUndefined();
    expect(detail.venue.accessibilityContact).toBeUndefined();
    expect(detail.venue.capacity).toBeUndefined();
    expect(detail.ticketing.onSaleAt).toBeUndefined();
    expect(detail.ticketing.salesEndAt).toBeUndefined();
    expect(detail.ticketing.startingPriceMinor).toBeUndefined();
    expect(detail.sections).toEqual([]);
  });

  it("accepts the extended detail shape, including postponed and held inventory", () => {
    const detail = parseDetail({
      subtitle: "A night of jazz",
      endsAt: "2026-07-01T13:00:00.000Z",
      doorsAt: "2026-07-01T09:00:00.000Z",
      minimumAge: 18,
      statusNotice: "Rescheduled to a later date.",
      eventLifecycle: "postponed",
      venue: {
        id: VENUE_ID,
        slug: "taipei-hall",
        name: "Taipei Hall",
        address: "1 Taipei Ave",
        city: "Taipei",
        region: "Taipei",
        postalCode: "100",
        mapUrl: "https://maps.example/taipei-hall",
        transitNote: "MRT Taipei 101",
        accessibilityContact: "access@example.test",
        capacity: 1500,
      },
      ticketing: {
        availability: "temporarily_unavailable",
        onSaleAt: "2026-06-01T00:00:00.000Z",
        salesEndAt: "2026-06-30T00:00:00.000Z",
        startingPriceMinor: 120000,
        currencyCode: "TWD",
        minTicketsPerOrder: 1,
        maxTicketsPerOrder: 8,
        waitlistEnabled: true,
        reminderEnabled: false,
      },
      sections: [
        {
          id: SECTION_ID,
          name: "Main Floor",
          priceMinor: 120000,
          capacity: 120,
          availability: "temporarily_unavailable",
          remainingCount: 0,
        },
      ],
    });

    expect(detail.eventLifecycle).toBe("postponed");
    expect(detail.venue.region).toBe("Taipei");
    expect(detail.venue.capacity).toBe(1500);
    expect(detail.ticketing.waitlistEnabled).toBe(true);
    expect(detail.sections[0]).toMatchObject({
      id: SECTION_ID,
      name: "Main Floor",
      availability: "temporarily_unavailable",
      remainingCount: 0,
    });
  });

  it.each(["upcoming", "ongoing", "ended", "cancelled", "postponed"])(
    "accepts the %s lifecycle value",
    (eventLifecycle) => {
      expect(parseDetail({ eventLifecycle }).eventLifecycle).toBe(eventLifecycle);
    },
  );

  it.each([
    ["missing eventLifecycle", { eventLifecycle: undefined }],
    ["an unknown eventLifecycle", { eventLifecycle: "delayed" }],
    [
      "a missing venue slug",
      { venue: { id: VENUE_ID, name: "Hall", address: "1 St", city: "Taipei" } },
    ],
    ["a non-v4 venue id", { venue: { ...(makeDetail().venue as object), id: "venue-1" } }],
    [
      "a missing waitlist flag",
      {
        ticketing: {
          availability: "available",
          currencyCode: "TWD",
          minTicketsPerOrder: 1,
          maxTicketsPerOrder: 8,
          reminderEnabled: false,
        },
      },
    ],
    [
      "a missing reminder flag",
      {
        ticketing: {
          availability: "available",
          currencyCode: "TWD",
          minTicketsPerOrder: 1,
          maxTicketsPerOrder: 8,
          waitlistEnabled: false,
        },
      },
    ],
    ["a fractional minimum age", { minimumAge: 12.5 }],
    ["a zero minimum age", { minimumAge: 0 }],
    [
      "an invalid nested section",
      {
        sections: [
          {
            id: SECTION_ID,
            name: "Main Floor",
            capacity: 12,
            availability: "limited",
          },
        ],
      },
    ],
    ["a missing sections array", { sections: undefined }],
  ])("rejects %s", (_case, overrides) => {
    expect(eventDetailSchema.safeParse(makeDetail(overrides as DetailInput)).success).toBe(false);
  });
});
