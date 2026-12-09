import { ProblemException } from "@/common/problem/problem.exception";
import type { PrismaService } from "@/core/prisma/prisma.service";
import type { SeatHoldsService } from "@/modules/seat-holds/seat-holds.service";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { INTERNAL_ERROR_CODE, seatMapSchema, type SeatMapDto } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { SeatMapService } from "./seat-map.service";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const VENUE_ID = "22222222-2222-4222-8222-222222222222";
const SECTION_ID = "33333333-3333-4333-8333-333333333333";
const SECTION_ID_2 = "44444444-4444-4444-8444-444444444444";
const SEAT_ID_1 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const SEAT_ID_2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2";
const SEAT_ID_3 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3";
const EVENT_SEAT_ID_1 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1";
const EVENT_SEAT_ID_2 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
const EVENT_SEAT_ID_3 = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3";
const PRICE_TIER_ID = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
const PRICE_TIER_ID_2 = "cccccccc-cccc-4ccc-8ccc-ccccccccccc2";

const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

type EventRecord = {
  id: string;
  slug: string;
  name: string;
  status: EventStatus;
  startsAt: Date;
  doorsAt: Date | null;
  timeZone: string;
  currencyCode: string;
  salesStartsAt: Date | null;
  salesEndsAt: Date | null;
  venue: {
    id: string;
    name: string;
    city: string;
    mapWidth: number | null;
    mapHeight: number | null;
    mapElements: Array<{
      id: string;
      type: "STAGE" | "PITCH" | "COURT" | "AISLE" | "ENTRANCE" | "OTHER";
      name: string | null;
      sortOrder: number;
      mapPath: string | null;
      x: number | null;
      y: number | null;
      width: number | null;
      height: number | null;
    }>;
  };
  eventPriceTiers: Array<{
    id: string;
    name: string;
    description: string | null;
    priceMinor: number;
    sortOrder: number;
  }>;
};

type SectionRecord = {
  id: string;
  name: string;
  sortOrder: number;
  mapPath: string | null;
  labelX: number | null;
  labelY: number | null;
  seats: Array<{
    id: string;
    rowLabel: string;
    seatNumber: number;
    seatType: "STANDARD" | "VIP" | "ACCESSIBLE";
    positionX: number | null;
    positionY: number | null;
  }>;
};

type EventSeatRecord = {
  id: string;
  seatId: string;
  status: EventSeatStatus;
  priceTierId: string | null;
};

function makeEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: EVENT_ID,
    slug: "taipei-show",
    name: "Taipei Show",
    status: EventStatus.PUBLISHED,
    startsAt: new Date("2026-07-01T19:00:00.000Z"),
    doorsAt: new Date("2026-07-01T18:00:00.000Z"),
    timeZone: "Asia/Taipei",
    currencyCode: "TWD",
    salesStartsAt: null,
    salesEndsAt: null,
    venue: {
      id: VENUE_ID,
      name: "Taipei Hall",
      city: "Taipei",
      mapWidth: 1200,
      mapHeight: 800,
      mapElements: [],
    },
    eventPriceTiers: [
      {
        id: PRICE_TIER_ID,
        name: "Standard",
        description: "Standard seating",
        priceMinor: 100000,
        sortOrder: 1,
      },
    ],
    ...overrides,
  };
}

function makeSection(overrides: Partial<SectionRecord> = {}): SectionRecord {
  return {
    id: SECTION_ID,
    name: "Main Floor",
    sortOrder: 1,
    mapPath: "M0 0 L100 0 L100 100 Z",
    labelX: 50,
    labelY: 50,
    seats: [
      {
        id: SEAT_ID_1,
        rowLabel: "A",
        seatNumber: 1,
        seatType: "STANDARD",
        positionX: 10,
        positionY: 20,
      },
    ],
    ...overrides,
  };
}

type MockPrisma = {
  event: { findUnique: ReturnType<typeof vi.fn> };
  section: { findMany: ReturnType<typeof vi.fn> };
  eventSeat: { findMany: ReturnType<typeof vi.fn> };
};

type MockSeatHolds = {
  getHeldSeatIds: ReturnType<typeof vi.fn>;
};

function createMocks(): { prisma: MockPrisma; seatHolds: MockSeatHolds; service: SeatMapService } {
  const prisma: MockPrisma = {
    event: { findUnique: vi.fn() },
    section: { findMany: vi.fn() },
    eventSeat: { findMany: vi.fn() },
  };
  const seatHolds: MockSeatHolds = {
    getHeldSeatIds: vi.fn(),
  };
  const service = new SeatMapService(
    prisma as unknown as PrismaService,
    seatHolds as unknown as SeatHoldsService,
  );
  return { prisma, seatHolds, service };
}

async function expectProblem(
  promise: Promise<unknown>,
  status: number,
  code: string,
): Promise<ProblemException> {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ProblemException);
  const problem = (error as ProblemException).problem;
  expect(problem.status).toBe(status);
  expect(problem.code).toBe(code);
  return error as ProblemException;
}

describe("SeatMapService.getSeatMap", () => {
  it("returns 404 EVENT_NOT_FOUND when event is missing", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );

    expect(prisma.event.findUnique).toHaveBeenCalledWith({
      where: { id: EVENT_ID },
      select: {
        id: true,
        slug: true,
        name: true,
        status: true,
        startsAt: true,
        doorsAt: true,
        timeZone: true,
        currencyCode: true,
        salesStartsAt: true,
        salesEndsAt: true,
        venue: {
          select: {
            id: true,
            name: true,
            city: true,
            mapWidth: true,
            mapHeight: true,
            mapElements: {
              orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
              select: {
                id: true,
                type: true,
                name: true,
                sortOrder: true,
                mapPath: true,
                x: true,
                y: true,
                width: true,
                height: true,
              },
            },
          },
        },
        eventPriceTiers: {
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          select: {
            id: true,
            name: true,
            description: true,
            priceMinor: true,
            sortOrder: true,
          },
        },
      },
    });
    expect(prisma.section.findMany).not.toHaveBeenCalled();
    expect(seatHolds.getHeldSeatIds).not.toHaveBeenCalled();
  });

  it("returns 404 EVENT_NOT_FOUND when event is DRAFT/unpublished", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent({ status: EventStatus.DRAFT }));

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );
  });

  it("returns 404 EVENT_NOT_FOUND when event status is not published/readable", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({ status: "COMPLETED" as unknown as EventStatus }),
    );

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );
  });

  it("returns 409 EVENT_CANCELLED when event is cancelled", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent({ status: EventStatus.CANCELLED }));

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      409,
      INTERNAL_ERROR_CODE.EVENT_CANCELLED,
    );
  });

  it("returns 409 SALES_POSTPONED when event is postponed", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent({ status: EventStatus.POSTPONED }));

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      409,
      INTERNAL_ERROR_CODE.SALES_POSTPONED,
    );
  });

  it("returns 409 SALES_NOT_STARTED when now < salesStartsAt", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({ status: EventStatus.PUBLISHED, salesStartsAt: at(1) }),
    );

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      409,
      INTERNAL_ERROR_CODE.SALES_NOT_STARTED,
    );
  });

  it("returns 409 SALES_ENDED when now > salesEndsAt", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({ status: EventStatus.PUBLISHED, salesEndsAt: at(-1) }),
    );

    await expectProblem(service.getSeatMap(EVENT_ID, NOW), 409, INTERNAL_ERROR_CODE.SALES_ENDED);
  });

  it("returns 500 SEAT_MAP_NOT_CONFIGURED when venue mapWidth is missing", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: null,
          mapHeight: 800,
          mapElements: [],
        },
      }),
    );

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      500,
      INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
    );
  });

  it("returns 500 SEAT_MAP_NOT_CONFIGURED when venue mapHeight is missing", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: 1200,
          mapHeight: null,
          mapElements: [],
        },
      }),
    );

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      500,
      INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
    );
  });

  it("returns 500 SEAT_MAP_NOT_CONFIGURED when no sections are configured", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([]);

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      500,
      INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
    );
  });

  it("returns 500 SEAT_MAP_NOT_CONFIGURED when sections have no seats", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection({ seats: [] })]);

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      500,
      INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
    );
  });

  it("propagates 503 SERVICE_UNAVAILABLE when hold lookup fails", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockRejectedValue(
      new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
        detail: "Seat availability is temporarily unavailable.",
      }),
    );

    await expectProblem(
      service.getSeatMap(EVENT_ID, NOW),
      503,
      INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
    );
  });

  it("maps happy path with event summary, availability, seat ids, section aggregates, tiers, labels, and asOf", async () => {
    const { prisma, seatHolds, service } = createMocks();
    const event = makeEvent({
      eventPriceTiers: [
        {
          id: PRICE_TIER_ID_2,
          name: "VIP",
          description: null,
          priceMinor: 200000,
          sortOrder: 2,
        },
        {
          id: PRICE_TIER_ID,
          name: "Standard",
          description: "Standard seating",
          priceMinor: 100000,
          sortOrder: 1,
        },
      ],
    });

    prisma.event.findUnique.mockResolvedValue(event);
    prisma.section.findMany.mockResolvedValue([
      makeSection({
        id: SECTION_ID,
        name: "Main Floor",
        sortOrder: 2,
        mapPath: "M0 0",
        labelX: 10,
        labelY: 20,
        seats: [
          {
            id: SEAT_ID_1,
            rowLabel: "A",
            seatNumber: 1,
            seatType: "STANDARD",
            positionX: 11,
            positionY: 21,
          },
          {
            id: SEAT_ID_2,
            rowLabel: "A",
            seatNumber: 2,
            seatType: "VIP",
            positionX: 12,
            positionY: 22,
          },
          {
            id: SEAT_ID_3,
            rowLabel: "A",
            seatNumber: 3,
            seatType: "ACCESSIBLE",
            positionX: null,
            positionY: null,
          },
        ],
      }),
      makeSection({
        id: SECTION_ID_2,
        name: "Balcony",
        sortOrder: 1,
        mapPath: null,
        labelX: null,
        labelY: 99,
        seats: [
          {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4",
            rowLabel: "B",
            seatNumber: 1,
            seatType: "STANDARD",
            positionX: 1,
            positionY: 2,
          },
        ],
      }),
    ]);

    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      },
      {
        id: EVENT_SEAT_ID_2,
        seatId: SEAT_ID_2,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID_2,
      },
      {
        id: EVENT_SEAT_ID_3,
        seatId: SEAT_ID_3,
        status: EventSeatStatus.SOLD,
        priceTierId: PRICE_TIER_ID,
      },
    ] satisfies EventSeatRecord[]);

    // AVAILABLE event seats are queried in eventSeat.findMany result order filtered to AVAILABLE
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set([EVENT_SEAT_ID_2]));

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(prisma.section.findMany).toHaveBeenCalledWith({
      where: { venueId: VENUE_ID },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        sortOrder: true,
        mapPath: true,
        labelX: true,
        labelY: true,
        seats: {
          orderBy: [{ rowLabel: "asc" }, { seatNumber: "asc" }, { id: "asc" }],
          select: {
            id: true,
            rowLabel: true,
            seatNumber: true,
            seatType: true,
            positionX: true,
            positionY: true,
          },
        },
      },
    });

    expect(prisma.eventSeat.findMany).toHaveBeenCalledWith({
      where: { eventId: EVENT_ID },
      select: {
        id: true,
        seatId: true,
        status: true,
        priceTierId: true,
      },
    });

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledTimes(1);
    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, [
      EVENT_SEAT_ID_1,
      EVENT_SEAT_ID_2,
    ]);

    const expected: SeatMapDto = {
      eventId: EVENT_ID,
      event: {
        id: EVENT_ID,
        slug: "taipei-show",
        title: "Taipei Show",
        startsAt: "2026-07-01T19:00:00.000Z",
        doorsAt: "2026-07-01T18:00:00.000Z",
        timeZone: "Asia/Taipei",
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
        },
      },
      venue: {
        id: VENUE_ID,
        name: "Taipei Hall",
        map: { width: 1200, height: 800 },
        mapElements: [],
      },
      priceTiers: [
        {
          id: PRICE_TIER_ID_2,
          name: "VIP",
          description: undefined,
          priceMinor: 200000,
          currencyCode: "TWD",
          sortOrder: 2,
        },
        {
          id: PRICE_TIER_ID,
          name: "Standard",
          description: "Standard seating",
          priceMinor: 100000,
          currencyCode: "TWD",
          sortOrder: 1,
        },
      ],
      sections: [
        {
          id: SECTION_ID,
          name: "Main Floor",
          sortOrder: 2,
          mapPath: "M0 0",
          labelPosition: { x: 10, y: 20 },
          availableCount: 1,
          totalSeatCount: 3,
          minPriceMinor: 100000,
          maxPriceMinor: 200000,
          priceTierIds: [PRICE_TIER_ID, PRICE_TIER_ID_2],
          seats: [
            {
              seatId: SEAT_ID_1,
              eventSeatId: EVENT_SEAT_ID_1,
              rowLabel: "A",
              seatNumber: 1,
              x: 11,
              y: 21,
              seatType: "STANDARD",
              priceTierId: PRICE_TIER_ID,
              availability: "available",
            },
            {
              seatId: SEAT_ID_2,
              eventSeatId: EVENT_SEAT_ID_2,
              rowLabel: "A",
              seatNumber: 2,
              x: 12,
              y: 22,
              seatType: "VIP",
              priceTierId: PRICE_TIER_ID_2,
              availability: "held",
            },
            {
              seatId: SEAT_ID_3,
              eventSeatId: EVENT_SEAT_ID_3,
              rowLabel: "A",
              seatNumber: 3,
              x: 0,
              y: 0,
              seatType: "ACCESSIBLE",
              priceTierId: PRICE_TIER_ID,
              availability: "sold",
            },
          ],
        },
        {
          id: SECTION_ID_2,
          name: "Balcony",
          sortOrder: 1,
          mapPath: undefined,
          labelPosition: undefined,
          availableCount: 0,
          totalSeatCount: 1,
          minPriceMinor: undefined,
          maxPriceMinor: undefined,
          priceTierIds: [],
          seats: [
            {
              seatId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4",
              eventSeatId: undefined,
              rowLabel: "B",
              seatNumber: 1,
              x: 1,
              y: 2,
              seatType: "STANDARD",
              priceTierId: undefined,
              availability: "not_for_sale",
            },
          ],
        },
      ],
      asOf: NOW.toISOString(),
    };

    expect(result).toEqual(expected);
  });

  it("omits doorsAt when event has no doors time and keeps event summary mapping", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent({ doorsAt: null, name: "Doors TBD" }));
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(result.event).toEqual({
      id: EVENT_ID,
      slug: "taipei-show",
      title: "Doors TBD",
      startsAt: "2026-07-01T19:00:00.000Z",
      doorsAt: undefined,
      timeZone: "Asia/Taipei",
      venue: {
        id: VENUE_ID,
        name: "Taipei Hall",
        city: "Taipei",
      },
    });
    expect("doorsAt" in result.event).toBe(true);
    expect(result.event.doorsAt).toBeUndefined();
  });

  it("passes only AVAILABLE event seats to hold lookup (none when all sold)", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.SOLD,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledTimes(1);
    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, []);
    expect(result.sections[0]?.seats[0]).toMatchObject({
      seatId: SEAT_ID_1,
      eventSeatId: EVENT_SEAT_ID_1,
      availability: "sold",
    });
  });

  it("maps venue.mapElements, normalizing nulls and keeping rect/mapPath forms", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: 1200,
          mapHeight: 800,
          mapElements: [
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd01",
              type: "STAGE",
              name: "Main Stage",
              sortOrder: 1,
              mapPath: null,
              x: 10,
              y: 20,
              width: 300,
              height: 100,
            },
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd02",
              type: "ENTRANCE",
              name: null,
              sortOrder: 2,
              mapPath: "M1 2 L3 4",
              x: null,
              y: null,
              width: null,
              height: null,
            },
          ],
        },
      }),
    );
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(result.venue.mapElements).toEqual([
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd01",
        type: "STAGE",
        name: "Main Stage",
        sortOrder: 1,
        mapPath: undefined,
        rect: { x: 10, y: 20, width: 300, height: 100 },
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd02",
        type: "ENTRANCE",
        name: undefined,
        sortOrder: 2,
        mapPath: "M1 2 L3 4",
        rect: undefined,
      },
    ]);
  });

  it("skips venue.mapElements that have neither mapPath nor complete rect", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: 1200,
          mapHeight: 800,
          mapElements: [
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd11",
              type: "OTHER",
              name: "Incomplete rect",
              sortOrder: 1,
              mapPath: null,
              x: 1,
              y: 2,
              width: null,
              height: 4,
            },
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd12",
              type: "AISLE",
              name: "No geometry",
              sortOrder: 2,
              mapPath: null,
              x: null,
              y: null,
              width: null,
              height: null,
            },
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd13",
              type: "COURT",
              name: "Valid path",
              sortOrder: 3,
              mapPath: "M0 0 L1 1",
              x: null,
              y: null,
              width: null,
              height: null,
            },
          ],
        },
      }),
    );
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(result.venue.mapElements).toEqual([
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddd13",
        type: "COURT",
        name: "Valid path",
        sortOrder: 3,
        mapPath: "M0 0 L1 1",
        rect: undefined,
      },
    ]);
  });

  it("preserves venue.mapElements order as returned by Prisma", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: 1200,
          mapHeight: 800,
          mapElements: [
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd22",
              type: "PITCH",
              name: "Second",
              sortOrder: 2,
              mapPath: "M2 2",
              x: null,
              y: null,
              width: null,
              height: null,
            },
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd21",
              type: "STAGE",
              name: "First",
              sortOrder: 1,
              mapPath: "M1 1",
              x: null,
              y: null,
              width: null,
              height: null,
            },
          ],
        },
      }),
    );
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(result.venue.mapElements.map((element) => element.id)).toEqual([
      "dddddddd-dddd-4ddd-8ddd-dddddddddd22",
      "dddddddd-dddd-4ddd-8ddd-dddddddddd21",
    ]);
  });

  it("returns a seat map whose venue.mapElements are accepted by seatMapSchema", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        venue: {
          id: VENUE_ID,
          name: "Taipei Hall",
          city: "Taipei",
          mapWidth: 1200,
          mapHeight: 800,
          mapElements: [
            {
              id: "dddddddd-dddd-4ddd-8ddd-dddddddddd31",
              type: "STAGE",
              name: "Stage",
              sortOrder: 1,
              mapPath: null,
              x: 0,
              y: 0,
              width: 100,
              height: 50,
            },
          ],
        },
      }),
    );
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      } satisfies EventSeatRecord,
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);

    expect(seatMapSchema.safeParse(result).success).toBe(true);
  });

  it("computes section aggregates with deduped priceTierIds and no-price fallback", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(
      makeEvent({
        eventPriceTiers: [
          { id: PRICE_TIER_ID, name: "Std", description: null, priceMinor: 90000, sortOrder: 1 },
          { id: PRICE_TIER_ID_2, name: "VIP", description: null, priceMinor: 150000, sortOrder: 2 },
        ],
      }),
    );
    prisma.section.findMany.mockResolvedValue([
      makeSection({
        seats: [
          {
            id: SEAT_ID_1,
            rowLabel: "A",
            seatNumber: 1,
            seatType: "STANDARD",
            positionX: 1,
            positionY: 1,
          },
          {
            id: SEAT_ID_2,
            rowLabel: "A",
            seatNumber: 2,
            seatType: "STANDARD",
            positionX: 2,
            positionY: 2,
          },
          {
            id: SEAT_ID_3,
            rowLabel: "A",
            seatNumber: 3,
            seatType: "STANDARD",
            positionX: 3,
            positionY: 3,
          },
        ],
      }),
    ]);
    prisma.eventSeat.findMany.mockResolvedValue([
      {
        id: EVENT_SEAT_ID_1,
        seatId: SEAT_ID_1,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID_2,
      },
      {
        id: EVENT_SEAT_ID_2,
        seatId: SEAT_ID_2,
        status: EventSeatStatus.AVAILABLE,
        priceTierId: PRICE_TIER_ID,
      },
      // duplicate tier + sold still contributes to min/max/priceTierIds presence
      {
        id: EVENT_SEAT_ID_3,
        seatId: SEAT_ID_3,
        status: EventSeatStatus.SOLD,
        priceTierId: PRICE_TIER_ID_2,
      },
    ] satisfies EventSeatRecord[]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getSeatMap(EVENT_ID, NOW);
    const section = result.sections[0]!;

    expect(section.totalSeatCount).toBe(3);
    expect(section.availableCount).toBe(2);
    expect(section.minPriceMinor).toBe(90000);
    expect(section.maxPriceMinor).toBe(150000);
    expect(section.priceTierIds).toEqual([PRICE_TIER_ID_2, PRICE_TIER_ID]);
    // every mapped seat uses seatId/eventSeatId (no legacy id)
    for (const seat of section.seats) {
      expect(seat).toHaveProperty("seatId");
      expect(seat).not.toHaveProperty("id");
      expect(typeof seat.eventSeatId).toBe("string");
    }
  });
});
