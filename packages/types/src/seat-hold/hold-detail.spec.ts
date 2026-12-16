import { describe, expect, it } from "vitest";
import { holdDetailSchema } from "./hold-detail";

const HOLD_ID = "22222222-2222-4222-8222-222222222222";
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const SEAT_ID = "33333333-3333-4333-8333-333333333333";

function makeHoldDetail(overrides: Record<string, unknown> = {}) {
  return {
    id: HOLD_ID,
    eventId: EVENT_ID,
    event: {
      slug: "jazz-night",
      title: "Jazz Night",
      startsAt: "2026-12-20T19:00:00.000Z",
      doorsAt: "2026-12-20T18:00:00.000Z",
      timeZone: "Asia/Taipei",
      venue: { name: "Blue Note", city: "Taipei" },
    },
    status: "ACTIVE",
    expiresAt: "2026-12-15T10:10:00.000Z",
    serverNow: "2026-12-15T10:00:00.000Z",
    seats: [
      {
        eventSeatId: SEAT_ID,
        sectionName: "Floor",
        rowLabel: "A",
        seatNumber: 1,
        priceMinor: 500,
      },
    ],
    totalMinor: 500,
    currencyCode: "TWD",
    ...overrides,
  };
}

describe("holdDetailSchema", () => {
  it("parses the unified hold detail shape including optional bookingId", () => {
    const parsed = holdDetailSchema.parse(
      makeHoldDetail({ bookingId: "55555555-5555-4555-8555-555555555555" }),
    );

    expect(parsed.event.title).toBe("Jazz Night");
    expect(parsed.event.venue.city).toBe("Taipei");
    expect(parsed.serverNow).toBe("2026-12-15T10:00:00.000Z");
    expect(parsed.seats[0]).toMatchObject({
      sectionName: "Floor",
      rowLabel: "A",
      seatNumber: 1,
      priceMinor: 500,
    });
    expect(parsed.bookingId).toBe("55555555-5555-4555-8555-555555555555");
  });

  it("omits optional fields when not provided", () => {
    const parsed = holdDetailSchema.parse(
      makeHoldDetail({
        event: {
          slug: "jazz-night",
          title: "Jazz Night",
          startsAt: "2026-12-20T19:00:00.000Z",
          timeZone: "Asia/Taipei",
          venue: { name: "Blue Note", city: "Taipei" },
        },
      }),
    );

    expect(parsed.event.doorsAt).toBeUndefined();
    expect(parsed.bookingId).toBeUndefined();
  });

  it("rejects invalid totalMinor/currencyCode/seat values", () => {
    expect(() => holdDetailSchema.parse(makeHoldDetail({ totalMinor: -1 }))).toThrow();
    expect(() => holdDetailSchema.parse(makeHoldDetail({ currencyCode: "TW" }))).toThrow();
    expect(() => holdDetailSchema.parse(makeHoldDetail({ currencyCode: "TWD1" }))).toThrow();
    expect(() =>
      holdDetailSchema.parse(
        makeHoldDetail({
          seats: [
            {
              eventSeatId: SEAT_ID,
              sectionName: "Floor",
              rowLabel: "A",
              seatNumber: 0,
              priceMinor: 500,
            },
          ],
        }),
      ),
    ).toThrow();
  });
});
