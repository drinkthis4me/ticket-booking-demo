import { ProblemException } from "@/common/problem/problem.exception";
import type { PrismaService } from "@/core/prisma/prisma.service";
import type { SeatHoldsService } from "@/modules/seat-holds/seat-holds.service";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import {
  EXACT_SECTION_REMAINING_COUNT_LIMIT,
  INTERNAL_ERROR_CODE,
  LOW_INVENTORY_THRESHOLD,
  eventInventorySchema,
} from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { InventoryService } from "./inventory.service";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const VENUE_ID = "22222222-2222-4222-8222-222222222222";
const SECTION_ID = "33333333-3333-4333-8333-333333333333";
const SECTION_ID_2 = "44444444-4444-4444-8444-444444444444";

const at = (hoursFromNow: number) => new Date(NOW.getTime() + hoursFromNow * 60 * 60 * 1000);

type EventRecord = {
  id: string;
  status: EventStatus;
  currencyCode: string;
  salesStartsAt: Date | null;
  salesEndsAt: Date | null;
  endsAt: Date | null;
  venueId: string;
};

type SectionRecord = {
  id: string;
  name: string;
  sortOrder: number;
};

type EventSeatRecord = {
  id: string;
  status: EventSeatStatus;
  priceTier: { priceMinor: number };
  seat: { sectionId: string };
};

function makeEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: EVENT_ID,
    status: EventStatus.PUBLISHED,
    currencyCode: "TWD",
    salesStartsAt: at(-1),
    salesEndsAt: at(2),
    endsAt: at(3),
    venueId: VENUE_ID,
    ...overrides,
  };
}

function makeSection(overrides: Partial<SectionRecord> = {}): SectionRecord {
  return {
    id: SECTION_ID,
    name: "Main Floor",
    sortOrder: 1,
    ...overrides,
  };
}

function makeEventSeat(overrides: Partial<EventSeatRecord> = {}): EventSeatRecord {
  return {
    id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1",
    status: EventSeatStatus.AVAILABLE,
    priceTier: { priceMinor: 100000 },
    seat: { sectionId: SECTION_ID },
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

function createMocks(): {
  prisma: MockPrisma;
  seatHolds: MockSeatHolds;
  service: InventoryService;
} {
  const prisma: MockPrisma = {
    event: { findUnique: vi.fn() },
    section: { findMany: vi.fn() },
    eventSeat: { findMany: vi.fn() },
  };
  const seatHolds: MockSeatHolds = {
    getHeldSeatIds: vi.fn(),
  };
  return {
    prisma,
    seatHolds,
    service: new InventoryService(
      prisma as unknown as PrismaService,
      seatHolds as unknown as SeatHoldsService,
    ),
  };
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

describe("InventoryService.getEventInventory", () => {
  it("returns 404 EVENT_NOT_FOUND when event is missing", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.getEventInventory(EVENT_ID, NOW),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );

    expect(prisma.event.findUnique).toHaveBeenCalledWith({
      where: { id: EVENT_ID },
      select: {
        id: true,
        status: true,
        currencyCode: true,
        salesStartsAt: true,
        salesEndsAt: true,
        endsAt: true,
        venueId: true,
      },
    });
    expect(prisma.section.findMany).not.toHaveBeenCalled();
    expect(prisma.eventSeat.findMany).not.toHaveBeenCalled();
    expect(seatHolds.getHeldSeatIds).not.toHaveBeenCalled();
  });

  it("returns 404 EVENT_NOT_FOUND when event is DRAFT", async () => {
    const { prisma, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent({ status: EventStatus.DRAFT }));

    await expectProblem(
      service.getEventInventory(EVENT_ID, NOW),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );
  });

  it.each([EventStatus.CANCELLED, EventStatus.POSTPONED])(
    "returns 200 with all sections not_available for %s events",
    async (status) => {
      const { prisma, seatHolds, service } = createMocks();
      prisma.event.findUnique.mockResolvedValue(makeEvent({ status }));
      prisma.section.findMany.mockResolvedValue([
        makeSection({ id: SECTION_ID, name: "Main Floor", sortOrder: 1 }),
        makeSection({ id: SECTION_ID_2, name: "Balcony", sortOrder: 2 }),
      ]);
      prisma.eventSeat.findMany.mockResolvedValue([
        makeEventSeat({
          id: "s1",
          seat: { sectionId: SECTION_ID },
          status: EventSeatStatus.AVAILABLE,
        }),
        makeEventSeat({ id: "s2", seat: { sectionId: SECTION_ID }, status: EventSeatStatus.SOLD }),
        makeEventSeat({
          id: "s3",
          seat: { sectionId: SECTION_ID_2 },
          status: EventSeatStatus.AVAILABLE,
        }),
      ]);

      const result = await service.getEventInventory(EVENT_ID, NOW);

      expect(prisma.section.findMany).toHaveBeenCalledWith({
        where: { venueId: VENUE_ID },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        select: { id: true, name: true, sortOrder: true },
      });
      expect(prisma.eventSeat.findMany).toHaveBeenCalledWith({
        where: { eventId: EVENT_ID },
        select: {
          id: true,
          status: true,
          priceTier: { select: { priceMinor: true } },
          seat: { select: { sectionId: true } },
        },
      });
      expect(seatHolds.getHeldSeatIds).not.toHaveBeenCalled();
      expect(result).toEqual({
        eventId: EVENT_ID,
        currencyCode: "TWD",
        asOf: NOW.toISOString(),
        sections: [
          {
            id: SECTION_ID,
            name: "Main Floor",
            capacity: 2,
            availability: "not_available",
          },
          {
            id: SECTION_ID_2,
            name: "Balcony",
            capacity: 1,
            availability: "not_available",
          },
        ],
      });
      expect(eventInventorySchema.safeParse(result).success).toBe(true);
      for (const section of result.sections) {
        expect(section).not.toHaveProperty("remainingCount");
        expect(section).not.toHaveProperty("priceMinor");
      }
    },
  );

  it.each([
    ["sales not started", { salesStartsAt: at(1), salesEndsAt: at(2), endsAt: at(3) }],
    ["sales ended", { salesStartsAt: at(-3), salesEndsAt: at(-1), endsAt: at(3) }],
    ["event ended", { salesStartsAt: at(-3), salesEndsAt: at(2), endsAt: NOW }],
  ])(
    "returns 200 with all sections not_available when published but %s",
    async (_label, overrides) => {
      const { prisma, seatHolds, service } = createMocks();
      prisma.event.findUnique.mockResolvedValue(makeEvent(overrides));
      prisma.section.findMany.mockResolvedValue([makeSection()]);
      prisma.eventSeat.findMany.mockResolvedValue([
        makeEventSeat({
          id: "s1",
          status: EventSeatStatus.AVAILABLE,
          priceTier: { priceMinor: 100000 },
        }),
        makeEventSeat({
          id: "s2",
          status: EventSeatStatus.SOLD,
          priceTier: { priceMinor: 200000 },
        }),
      ]);

      const result = await service.getEventInventory(EVENT_ID, NOW);

      expect(seatHolds.getHeldSeatIds).not.toHaveBeenCalled();
      expect(result.sections).toEqual([
        {
          id: SECTION_ID,
          name: "Main Floor",
          capacity: 2,
          availability: "not_available",
        },
      ]);
      expect(result.sections[0]).not.toHaveProperty("remainingCount");
      expect(result.sections[0]).not.toHaveProperty("priceMinor");
    },
  );

  it("computes real availability for published in-window events", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({
        id: "s1",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 150000 },
      }),
      makeEventSeat({
        id: "s2",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 120000 },
      }),
      makeEventSeat({ id: "s3", status: EventSeatStatus.SOLD, priceTier: { priceMinor: 90000 } }),
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, ["s1", "s2"]);
    expect(result.sections[0]).toEqual({
      id: SECTION_ID,
      name: "Main Floor",
      priceMinor: 120000,
      capacity: 3,
      availability: "low",
      remainingCount: 2,
    });
    expect(eventInventorySchema.safeParse(result).success).toBe(true);
  });

  it("marks section low at exactly the threshold", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    const seats: EventSeatRecord[] = Array.from({ length: 20 }, (_, i) =>
      makeEventSeat({
        id: `s-${i + 1}`,
        status: i < LOW_INVENTORY_THRESHOLD ? EventSeatStatus.AVAILABLE : EventSeatStatus.SOLD,
        priceTier: { priceMinor: 100000 + i },
      }),
    );
    prisma.eventSeat.findMany.mockResolvedValue(seats);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(result.sections[0]).toMatchObject({
      capacity: 20,
      availability: "low",
      remainingCount: LOW_INVENTORY_THRESHOLD,
    });
  });

  it("marks section sold_out when no seats remain and none are actively held", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({ id: "s1", status: EventSeatStatus.SOLD }),
      makeEventSeat({ id: "s2", status: EventSeatStatus.SOLD }),
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, []);
    expect(result.sections[0]).toEqual({
      id: SECTION_ID,
      name: "Main Floor",
      priceMinor: 100000,
      capacity: 2,
      availability: "sold_out",
      remainingCount: 0,
    });
  });

  it("marks section sold_out when capacity is zero", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, []);
    expect(result.sections[0]).toEqual({
      id: SECTION_ID,
      name: "Main Floor",
      capacity: 0,
      availability: "sold_out",
      remainingCount: 0,
    });
  });

  it("marks section temporarily_unavailable when all remaining seats are actively held", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({
        id: "s1",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 100000 },
      }),
      makeEventSeat({
        id: "s2",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 200000 },
      }),
      makeEventSeat({ id: "s3", status: EventSeatStatus.SOLD, priceTier: { priceMinor: 50000 } }),
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set(["s1", "s2"]));

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, ["s1", "s2"]);
    expect(result.sections[0]).toEqual({
      id: SECTION_ID,
      name: "Main Floor",
      priceMinor: 50000,
      capacity: 3,
      availability: "temporarily_unavailable",
      remainingCount: 0,
    });
  });

  it("returns exact remainingCount up to limit and omits it above limit", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([
      makeSection({ id: SECTION_ID, name: "At Limit", sortOrder: 1 }),
      makeSection({ id: SECTION_ID_2, name: "Above Limit", sortOrder: 2 }),
    ]);

    const atLimitSeats = Array.from({ length: EXACT_SECTION_REMAINING_COUNT_LIMIT }, (_, i) =>
      makeEventSeat({
        id: `at-${i + 1}`,
        status: EventSeatStatus.AVAILABLE,
        seat: { sectionId: SECTION_ID },
      }),
    );
    const aboveLimitSeats = Array.from(
      { length: EXACT_SECTION_REMAINING_COUNT_LIMIT + 1 },
      (_, i) =>
        makeEventSeat({
          id: `above-${i + 1}`,
          status: EventSeatStatus.AVAILABLE,
          seat: { sectionId: SECTION_ID_2 },
        }),
    );
    prisma.eventSeat.findMany.mockResolvedValue([...atLimitSeats, ...aboveLimitSeats]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set());

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(result.sections[0]?.remainingCount).toBe(EXACT_SECTION_REMAINING_COUNT_LIMIT);
    expect(result.sections[1]?.remainingCount).toBeUndefined();
  });

  it("excludes held and sold seats from priceMinor and ignores seats without EventSeat records", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([
      makeSection({ id: SECTION_ID, name: "Has Seats", sortOrder: 1 }),
      makeSection({ id: SECTION_ID_2, name: "No EventSeats", sortOrder: 2 }),
    ]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({
        id: "sold",
        status: EventSeatStatus.SOLD,
        priceTier: { priceMinor: 50000 },
        seat: { sectionId: SECTION_ID },
      }),
      makeEventSeat({
        id: "held",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 60000 },
        seat: { sectionId: SECTION_ID },
      }),
      makeEventSeat({
        id: "free",
        status: EventSeatStatus.AVAILABLE,
        priceTier: { priceMinor: 120000 },
        seat: { sectionId: SECTION_ID },
      }),
    ]);
    // only AVAILABLE seats checked: held, free
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set(["held"]));

    const result = await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, ["held", "free"]);
    expect(result.sections[0]).toMatchObject({
      id: SECTION_ID,
      priceMinor: 120000,
      capacity: 3,
      availability: "low",
      remainingCount: 1,
    });
    expect(result.sections[1]).toEqual({
      id: SECTION_ID_2,
      name: "No EventSeats",
      capacity: 0,
      availability: "sold_out",
      remainingCount: 0,
    });
  });

  it("checks hold lookup only for AVAILABLE seats", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({ id: "sold-1", status: EventSeatStatus.SOLD }),
      makeEventSeat({ id: "avail-1", status: EventSeatStatus.AVAILABLE }),
      makeEventSeat({ id: "sold-2", status: EventSeatStatus.SOLD }),
      makeEventSeat({ id: "avail-2", status: EventSeatStatus.AVAILABLE }),
    ]);
    seatHolds.getHeldSeatIds.mockResolvedValue(new Set(["avail-2"]));

    await service.getEventInventory(EVENT_ID, NOW);

    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledTimes(1);
    expect(seatHolds.getHeldSeatIds).toHaveBeenCalledWith(EVENT_ID, ["avail-1", "avail-2"]);
  });

  it("propagates 503 SERVICE_UNAVAILABLE when hold lookup fails", async () => {
    const { prisma, seatHolds, service } = createMocks();
    prisma.event.findUnique.mockResolvedValue(makeEvent());
    prisma.section.findMany.mockResolvedValue([makeSection()]);
    prisma.eventSeat.findMany.mockResolvedValue([
      makeEventSeat({ id: "s1", status: EventSeatStatus.AVAILABLE }),
    ]);
    seatHolds.getHeldSeatIds.mockRejectedValue(
      new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
        detail: "Seat availability is temporarily unavailable.",
      }),
    );

    await expectProblem(
      service.getEventInventory(EVENT_ID, NOW),
      503,
      INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
    );
  });
});
