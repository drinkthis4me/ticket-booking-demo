import type { SeatMapDto, SeatMapSectionDto, SeatDto } from "@ticket-booking/types";

export function makeSeat(overrides: Partial<SeatDto> = {}): SeatDto {
  return {
    seatId: "11111111-1111-4111-8111-111111111111",
    eventSeatId: "22222222-2222-4222-8222-222222222222",
    rowLabel: "A",
    seatNumber: 1,
    seatType: "STANDARD",
    x: 10,
    y: 20,
    priceTierId: "33333333-3333-4333-8333-333333333333",
    availability: "available",
    ...overrides,
  };
}

export function makeSeatMapSection(overrides: Partial<SeatMapSectionDto> = {}): SeatMapSectionDto {
  return {
    id: "44444444-4444-4444-8444-444444444444",
    name: "Orchestra",
    sortOrder: 1,
    availableCount: 2,
    totalSeatCount: 2,
    minPriceMinor: 6400,
    maxPriceMinor: 6400,
    priceTierIds: ["33333333-3333-4333-8333-333333333333"],
    seats: [
      makeSeat(),
      makeSeat({
        seatId: "11111111-1111-4111-8111-111111111112",
        eventSeatId: "22222222-2222-4222-8222-222222222223",
        seatNumber: 2,
        x: 30,
      }),
    ],
    ...overrides,
  };
}

export const seatMap: SeatMapDto = {
  eventId: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
  event: {
    id: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
    slug: "mira-sol-night-bloom-tour",
    title: "Mira Sol: Night Bloom Tour",
    startsAt: "2027-03-13T20:00:00-05:00",
    doorsAt: "2027-03-13T19:00:00-05:00",
    timeZone: "America/New_York",
    venue: {
      id: "7a1f0c2e-9b3d-4e5f-8a6b-1c2d3e4f5a6b",
      name: "Meridian Theatre",
      city: "Washington",
    },
  },
  venue: {
    id: "7a1f0c2e-9b3d-4e5f-8a6b-1c2d3e4f5a6b",
    name: "Meridian Theatre",
    map: { width: 1000, height: 800 },
    mapElements: [
      {
        id: "55555555-5555-4555-8555-555555555555",
        type: "STAGE",
        name: "Stage",
        sortOrder: 1,
        rect: { x: 400, y: 10, width: 200, height: 50 },
      },
    ],
  },
  priceTiers: [
    {
      id: "33333333-3333-4333-8333-333333333333",
      name: "Standard",
      priceMinor: 6400,
      currencyCode: "USD",
      sortOrder: 1,
    },
  ],
  sections: [makeSeatMapSection()],
  asOf: "2026-12-07T12:00:00Z",
};

export function makeSeatMap(overrides: Partial<SeatMapDto> = {}): SeatMapDto {
  return {
    ...seatMap,
    ...overrides,
    event: { ...seatMap.event, ...overrides.event },
    venue: { ...seatMap.venue, ...overrides.venue },
  };
}
