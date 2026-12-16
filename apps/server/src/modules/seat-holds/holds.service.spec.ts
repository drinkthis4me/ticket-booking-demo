import { ProblemException } from "@/common/problem/problem.exception";
import type { AppConfigService } from "@/core/config";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { HoldStatus } from "@/generated/prisma/client";
import { HoldsService } from "./holds.service";
import type { SeatLockService } from "./seat-lock.service";

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const HOLD_ID = "22222222-2222-4222-8222-222222222222";
const SEAT_1 = "33333333-3333-4333-8333-333333333333";
const SEAT_2 = "44444444-4444-4444-8444-444444444444";
const REQUEST_KEY = "req-1";

type MockPrisma = {
  hold: {
    findUnique: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };
  event: {
    findUnique: ReturnType<typeof vi.fn>;
  };
  eventSeat: {
    findMany: ReturnType<typeof vi.fn>;
  };
  $transaction: ReturnType<typeof vi.fn>;
};

type MockSeatLocks = {
  acquireSeats: ReturnType<typeof vi.fn>;
  releaseOwnedSeats: ReturnType<typeof vi.fn>;
  countOwnedLocks: ReturnType<typeof vi.fn>;
};

type MockConfig = {
  holdMaxSeats: number;
  holdTtlSeconds: number;
};

function createMocks(): {
  prisma: MockPrisma;
  seatLocks: MockSeatLocks;
  config: MockConfig;
  service: HoldsService;
} {
  const prisma: MockPrisma = {
    hold: {
      findUnique: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    event: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    } as unknown as MockPrisma["event"],
    eventSeat: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const seatLocks: MockSeatLocks = {
    acquireSeats: vi.fn(),
    releaseOwnedSeats: vi.fn().mockResolvedValue(0),
    countOwnedLocks: vi.fn(),
  };

  const config: MockConfig = {
    holdMaxSeats: 8,
    holdTtlSeconds: 600,
  };

  return {
    prisma,
    seatLocks,
    config,
    service: new HoldsService(
      prisma as unknown as PrismaService,
      seatLocks as unknown as SeatLockService,
      config as unknown as AppConfigService,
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

function makeEventSeat(
  overrides: Partial<{
    id: string;
    status: "AVAILABLE" | "HELD" | "SOLD";
    priceMinor: number;
    currencyCode: string;
  }> = {},
) {
  return {
    id: overrides.id ?? SEAT_1,
    status: overrides.status ?? "AVAILABLE",
    priceTier: { priceMinor: overrides.priceMinor ?? 500 },
    event: { currencyCode: overrides.currencyCode ?? "TWD" },
  };
}

function makeHoldDetailRecord(
  overrides: Partial<{
    id: string;
    userId: string;
    eventId: string;
    requestKey: string;
    status: HoldStatus;
    expiresAt: Date;
    seatIds: string[];
    priceMinor: number;
    currencyCode: string;
    booking: { id: string } | null;
    slug: string;
    eventName: string;
    startsAt: Date;
    doorsAt: Date | null;
    timeZone: string;
    venueName: string;
    venueCity: string;
    rowLabel: string;
    seatNumberStart: number;
    sectionName: string;
  }> = {},
) {
  const seatIds = overrides.seatIds ?? [SEAT_1];
  const priceMinor = overrides.priceMinor ?? 500;
  const currencyCode = overrides.currencyCode ?? "TWD";
  const booking = overrides.booking === undefined ? null : overrides.booking;
  return {
    id: overrides.id ?? HOLD_ID,
    userId: overrides.userId ?? USER_ID,
    eventId: overrides.eventId ?? EVENT_ID,
    requestKey: overrides.requestKey ?? REQUEST_KEY,
    status: overrides.status ?? HoldStatus.ACTIVE,
    expiresAt: overrides.expiresAt ?? new Date("2026-12-15T10:10:00.000Z"),
    createdAt: new Date("2026-12-15T10:00:00.000Z"),
    updatedAt: new Date("2026-12-15T10:00:00.000Z"),
    event: {
      id: overrides.eventId ?? EVENT_ID,
      slug: overrides.slug ?? "jazz-night",
      name: overrides.eventName ?? "Jazz Night",
      startsAt: overrides.startsAt ?? new Date("2026-12-20T19:00:00.000Z"),
      doorsAt: Object.prototype.hasOwnProperty.call(overrides, "doorsAt")
        ? overrides.doorsAt
        : new Date("2026-12-20T18:00:00.000Z"),
      timeZone: overrides.timeZone ?? "Asia/Taipei",
      currencyCode,
      venue: {
        name: overrides.venueName ?? "Blue Note",
        city: overrides.venueCity ?? "Taipei",
      },
    },
    seats: seatIds.map((eventSeatId, index) => ({
      eventSeatId,
      eventSeat: {
        priceTier: { priceMinor },
        seat: {
          rowLabel: overrides.rowLabel ?? "A",
          seatNumber: (overrides.seatNumberStart ?? 1) + index,
          section: { name: overrides.sectionName ?? "Floor" },
        },
      },
    })),
    booking,
  };
}

function expectedHoldDetailDto(
  record: ReturnType<typeof makeHoldDetailRecord>,
  overrides: Partial<{
    status: HoldStatus;
    serverNow: string;
    totalMinor: number;
  }> = {},
) {
  const seats = record.seats.map((seat) => ({
    eventSeatId: seat.eventSeatId,
    sectionName: seat.eventSeat.seat.section.name,
    rowLabel: seat.eventSeat.seat.rowLabel,
    seatNumber: seat.eventSeat.seat.seatNumber,
    priceMinor: seat.eventSeat.priceTier.priceMinor,
  }));
  const totalMinor = overrides.totalMinor ?? seats.reduce((sum, seat) => sum + seat.priceMinor, 0);
  return {
    id: record.id,
    eventId: record.eventId,
    event: {
      slug: record.event.slug,
      title: record.event.name,
      startsAt: record.event.startsAt.toISOString(),
      doorsAt: record.event.doorsAt?.toISOString(),
      timeZone: record.event.timeZone,
      venue: {
        name: record.event.venue.name,
        city: record.event.venue.city,
      },
    },
    status: overrides.status ?? record.status,
    expiresAt: record.expiresAt.toISOString(),
    serverNow: overrides.serverNow ?? "2026-12-15T10:00:00.000Z",
    seats,
    totalMinor,
    currencyCode: record.event.currencyCode,
    ...(record.booking ? { bookingId: record.booking.id } : {}),
  };
}

function mockCreateTransaction(
  prisma: MockPrisma,
  hold: {
    id: string;
    eventId: string;
    expiresAt: Date;
    seats?: { eventSeatId: string }[];
  },
): ReturnType<typeof vi.fn> {
  const create = vi.fn().mockResolvedValue({
    ...hold,
    seats: hold.seats ?? [{ eventSeatId: SEAT_1 }],
  });

  prisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
    const tx = {
      hold: {
        create,
      },
    };
    return cb(tx);
  });

  return create;
}

function makeReleaseHoldRecord(
  overrides: Partial<{
    status: HoldStatus;
    expiresAt: Date;
    locksReleasedAt: Date | null;
    seatIds: string[];
  }> = {},
) {
  return {
    id: HOLD_ID,
    userId: USER_ID,
    eventId: EVENT_ID,
    status: overrides.status ?? HoldStatus.ACTIVE,
    expiresAt: overrides.expiresAt ?? new Date("2026-12-15T10:10:00.000Z"),
    locksReleasedAt: overrides.locksReleasedAt ?? null,
    seats: (overrides.seatIds ?? [SEAT_1]).map((eventSeatId) => ({ eventSeatId })),
  };
}

function expectedLockCleanupUpdate(id: string, locksReleasedAt: unknown) {
  return {
    where: {
      id,
      status: {
        in: [HoldStatus.RELEASED, HoldStatus.EXPIRED, HoldStatus.FAILED, HoldStatus.CONSUMED],
      },
      locksReleasedAt: null,
    },
    data: { locksReleasedAt },
  };
}

function getLoggerErrorSpy(service: HoldsService) {
  return vi.spyOn(
    (service as unknown as { logger: { error: (...args: unknown[]) => unknown } }).logger,
    "error",
  );
}

function setupCreateRequestMocks(
  prisma: MockPrisma,
  options: { seatIds?: string[]; expiresAt?: Date } = {},
) {
  const seatIds = options.seatIds ?? [SEAT_1, SEAT_2];
  const expiresAt = options.expiresAt ?? new Date("2026-12-15T10:10:00.000Z");

  prisma.hold.findUnique.mockResolvedValue(null);
  prisma.event.findUnique.mockResolvedValue({
    id: EVENT_ID,
    status: "PUBLISHED",
    salesStartsAt: null,
    salesEndsAt: null,
  });
  prisma.eventSeat.findMany.mockResolvedValue(
    seatIds.map((id, index) =>
      makeEventSeat({ id, priceMinor: 500 + index * 200, currencyCode: "TWD" }),
    ),
  );

  const create = mockCreateTransaction(prisma, {
    id: HOLD_ID,
    eventId: EVENT_ID,
    expiresAt,
    seats: seatIds.map((eventSeatId) => ({ eventSeatId })),
  });

  return { create, expiresAt, seatIds };
}

describe("HoldsService.createHold", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  it("rejects when requesting more seats than the configured max", async () => {
    const { prisma, seatLocks, config } = createMocks();
    config.holdMaxSeats = 1;
    const service = new HoldsService(
      prisma as unknown as PrismaService,
      seatLocks as unknown as SeatLockService,
      config as unknown as AppConfigService,
    );

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1, SEAT_2], requestKey: REQUEST_KEY },
        now,
      ),
      400,
      INTERNAL_ERROR_CODE.INVALID_HOLD_REQUEST,
    );

    expect(error.problem.detail).toBe("You can hold at most 1 seats per request.");
    expect(prisma.hold.findUnique).not.toHaveBeenCalled();
    expect(seatLocks.acquireSeats).not.toHaveBeenCalled();
  });

  it("returns existing ACTIVE hold for same payload + ACTIVE unexpired (idempotent success)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt: new Date("2026-12-15T10:05:00.000Z"),
      seatIds: [SEAT_1],
    });
    prisma.hold.findUnique.mockResolvedValue(record);
    seatLocks.countOwnedLocks.mockResolvedValue(1);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.ACTIVE, serverNow: now.toISOString() }),
    );
    expect(result).not.toHaveProperty("bookingId");
    expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(seatLocks.acquireSeats).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("returns existing hold for same payload + CONSUMED with bookingId", async () => {
    const { prisma, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.CONSUMED,
      seatIds: [SEAT_1],
      booking: { id: "55555555-5555-4555-8555-555555555555" },
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.CONSUMED, serverNow: now.toISOString() }),
    );
    expect(result.bookingId).toBe("55555555-5555-4555-8555-555555555555");
  });

  it("returns 409 HOLD_REQUEST_IN_PROGRESS for same payload + PENDING", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(
      makeHoldDetailRecord({ status: HoldStatus.PENDING, seatIds: [SEAT_1] }),
    );

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.HOLD_REQUEST_IN_PROGRESS,
    );

    expect(error.problem.detail).toBe("A hold request with this key is already in progress.");
  });

  it("returns recorded terminal status for same payload + FAILED", async () => {
    const { prisma, service } = createMocks();
    const record = makeHoldDetailRecord({ status: HoldStatus.FAILED, seatIds: [SEAT_1] });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.FAILED, serverNow: now.toISOString() }),
    );
    expect(result).not.toHaveProperty("bookingId");
  });

  it("returns recorded terminal status for same payload + RELEASED", async () => {
    const { prisma, service } = createMocks();
    const record = makeHoldDetailRecord({ status: HoldStatus.RELEASED, seatIds: [SEAT_1] });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.RELEASED, serverNow: now.toISOString() }),
    );
  });

  it("returns recorded terminal status for same payload + EXPIRED (no DB write)", async () => {
    const { prisma, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.EXPIRED,
      seatIds: [SEAT_1],
      expiresAt: new Date("2026-12-15T09:00:00.000Z"),
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.EXPIRED, serverNow: now.toISOString() }),
    );
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("returns EXPIRED (effective, read-only) for same payload + ACTIVE but expired", async () => {
    const { prisma, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      seatIds: [SEAT_1],
      expiresAt: new Date("2026-12-15T09:59:59.000Z"),
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
      now,
    );

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.EXPIRED, serverNow: now.toISOString() }),
    );
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("returns 409 IDEMPOTENCY_KEY_REUSED when payload differs", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(
      makeHoldDetailRecord({ status: HoldStatus.ACTIVE, seatIds: [SEAT_2] }),
    );

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.IDEMPOTENCY_KEY_REUSED,
    );

    expect(error.problem.detail).toBe(
      "This request key was already used with a different request.",
    );
  });

  it("rejects when event is not found / not published (DRAFT treated as not found)", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "DRAFT",
      salesStartsAt: null,
      salesEndsAt: null,
    });

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      404,
      INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
    );
  });

  it("rejects when sales have not started", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: new Date("2026-12-15T11:00:00.000Z"),
      salesEndsAt: null,
    });

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SALES_NOT_STARTED,
    );
  });

  it("rejects when sales have ended", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: null,
      salesEndsAt: new Date("2026-12-15T09:00:00.000Z"),
    });

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SALES_ENDED,
    );
  });

  it("rejects when event is cancelled", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "CANCELLED",
      salesStartsAt: null,
      salesEndsAt: null,
    });

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.EVENT_CANCELLED,
    );
  });

  it("rejects when event is postponed", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "POSTPONED",
      salesStartsAt: null,
      salesEndsAt: null,
    });

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SALES_POSTPONED,
    );
  });

  it("rejects with 409 SEAT_NOT_AVAILABLE when a seat does not belong to the event", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: null,
      salesEndsAt: null,
    });
    prisma.eventSeat.findMany.mockResolvedValue([makeEventSeat({ id: SEAT_1 })]); // missing SEAT_2

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1, SEAT_2], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );
  });

  it("rejects with 409 SEAT_NOT_AVAILABLE when a seat is not AVAILABLE", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: null,
      salesEndsAt: null,
    });
    prisma.eventSeat.findMany.mockResolvedValue([makeEventSeat({ id: SEAT_1, status: "HELD" })]);

    await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );
  });

  it("creates PENDING hold, acquires Redis locks, marks ACTIVE, and returns full HoldDetailDto", async () => {
    const { prisma, seatLocks, config, service } = createMocks();
    const { create, expiresAt } = setupCreateRequestMocks(prisma);
    const detailRecord = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt,
      seatIds: [SEAT_1, SEAT_2],
    });
    prisma.hold.findUnique.mockReset();
    prisma.hold.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(detailRecord);
    seatLocks.acquireSeats.mockResolvedValue("acquired");
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1, SEAT_2], requestKey: REQUEST_KEY },
      now,
    );

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.hold.findUnique).toHaveBeenNthCalledWith(1, {
      where: { userId_requestKey: { userId: USER_ID, requestKey: REQUEST_KEY } },
      include: expect.objectContaining({
        event: expect.any(Object),
        seats: expect.any(Object),
        booking: { select: { id: true } },
      }),
    });
    expect(prisma.hold.findUnique).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID },
      include: expect.objectContaining({
        event: expect.any(Object),
        seats: expect.any(Object),
        booking: { select: { id: true } },
      }),
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        eventId: EVENT_ID,
        requestKey: REQUEST_KEY,
        status: HoldStatus.PENDING,
        expiresAt,
        seats: {
          create: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
        },
      },
      select: {
        id: true,
        eventId: true,
        expiresAt: true,
        seats: { select: { eventSeatId: true } },
      },
    });
    expect(seatLocks.acquireSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.acquireSeats).toHaveBeenCalledWith(
      EVENT_ID,
      [SEAT_1, SEAT_2],
      HOLD_ID,
      config.holdTtlSeconds,
    );
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledWith({
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.ACTIVE },
    });
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    expect(result).toEqual(
      expectedHoldDetailDto(detailRecord, {
        status: HoldStatus.ACTIVE,
        serverNow: now.toISOString(),
      }),
    );
    expect(result.event).toEqual({
      slug: "jazz-night",
      title: "Jazz Night",
      startsAt: "2026-12-20T19:00:00.000Z",
      doorsAt: "2026-12-20T18:00:00.000Z",
      timeZone: "Asia/Taipei",
      venue: { name: "Blue Note", city: "Taipei" },
    });
    expect(result.serverNow).toBe(now.toISOString());
    expect(result.totalMinor).toBe(1000);
    expect(result.currencyCode).toBe("TWD");
    expect(result).not.toHaveProperty("bookingId");
    expect(result.seats).toEqual([
      { eventSeatId: SEAT_1, sectionName: "Floor", rowLabel: "A", seatNumber: 1, priceMinor: 500 },
      { eventSeatId: SEAT_2, sectionName: "Floor", rowLabel: "A", seatNumber: 2, priceMinor: 500 },
    ]);
  });

  it("cleans up a terminal hold when a worker changes PENDING -> FAILED before activation", async () => {
    const { prisma, seatLocks, service } = createMocks();
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    prisma.hold.findUnique
      .mockReset()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ status: HoldStatus.FAILED });
    seatLocks.acquireSeats.mockResolvedValue("acquired");
    // 1) guarded ACTIVE claim loses to the worker; 2) cleanup marker write succeeds.
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );

    expect(error.problem.detail).toBe("Hold could not be activated.");
    expect(seatLocks.acquireSeats).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.ACTIVE },
    });
    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.hold.findUnique).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID },
      select: { status: true },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, expect.any(Date)),
    );
  });

  it("marks FAILED and returns 409 when Redis lock acquisition conflicts", async () => {
    const { prisma, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: null,
      salesEndsAt: null,
    });
    prisma.eventSeat.findMany.mockResolvedValue([makeEventSeat({ id: SEAT_1 })]);
    const expiresAt = new Date("2026-12-15T10:10:00.000Z");
    mockCreateTransaction(prisma, {
      id: HOLD_ID,
      eventId: EVENT_ID,
      expiresAt,
      seats: [{ eventSeatId: SEAT_1 }],
    });
    seatLocks.acquireSeats.mockResolvedValue("conflict");
    // PENDING->FAILED claim succeeds; then cleanup marker is written.
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );

    expect(error.problem.detail).toBe("One or more seats cannot be held.");
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
      where: {
        id: HOLD_ID,
        status: {
          in: [HoldStatus.RELEASED, HoldStatus.EXPIRED, HoldStatus.FAILED, HoldStatus.CONSUMED],
        },
        locksReleasedAt: null,
      },
      data: { locksReleasedAt: expect.any(Date) },
    });
  });

  it("marks FAILED best-effort and returns 503 when Redis is unavailable during acquisition", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    const redisError = new Error("Redis timed out after possibly acquiring the locks");
    seatLocks.acquireSeats.mockRejectedValue(redisError);
    // PENDING->FAILED claim succeeds; then cleanup marker is written.
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(prisma.hold.updateMany).not.toHaveBeenCalledWith({
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.ACTIVE },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, expect.any(Date)),
    );
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to acquire seat locks for hold ${HOLD_ID}.`,
      redisError,
    );
  });

  it("releases owned Redis keys and marks FAILED best-effort when DB fails after Redis acquire", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    prisma.hold.findUnique.mockResolvedValue(null);
    prisma.event.findUnique.mockResolvedValue({
      id: EVENT_ID,
      status: "PUBLISHED",
      salesStartsAt: null,
      salesEndsAt: null,
    });
    prisma.eventSeat.findMany.mockResolvedValue([makeEventSeat({ id: SEAT_1 })]);
    mockCreateTransaction(prisma, {
      id: HOLD_ID,
      eventId: EVENT_ID,
      expiresAt: new Date("2026-12-15T10:10:00.000Z"),
    });
    seatLocks.acquireSeats.mockResolvedValue("acquired");
    const activationError = new Error("db down");
    // 1) ACTIVE transition fails; 2) PENDING->FAILED claim succeeds; 3) locksReleasedAt marker written
    prisma.hold.updateMany
      .mockRejectedValueOnce(activationError)
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 1 });

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
    // best-effort FAILED marking attempted
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(3, {
      where: {
        id: HOLD_ID,
        status: {
          in: [HoldStatus.RELEASED, HoldStatus.EXPIRED, HoldStatus.FAILED, HoldStatus.CONSUMED],
        },
        locksReleasedAt: null,
      },
      data: { locksReleasedAt: expect.any(Date) },
    });
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to activate hold ${HOLD_ID}.`,
      activationError,
    );
  });

  it("returns stable 503 when best-effort PENDING->FAILED claim fails after DB activation error", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    seatLocks.acquireSeats.mockResolvedValue("acquired");
    const activationError = new Error("db down on activate");
    const failClaimError = new Error("db down on fail claim");
    // 1) ACTIVE transition fails; 2) PENDING->FAILED claim also fails (swallowed by failPendingHoldAndCleanup)
    prisma.hold.updateMany
      .mockRejectedValueOnce(activationError)
      .mockRejectedValueOnce(failClaimError);

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.ACTIVE },
    });
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    // Cleanup could not progress past the failed claim.
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    expect(loggerError).toHaveBeenCalledTimes(2);
    expect(loggerError).toHaveBeenNthCalledWith(
      1,
      `Failed to activate hold ${HOLD_ID}.`,
      activationError,
    );
    expect(loggerError).toHaveBeenNthCalledWith(
      2,
      `Failed to finalize and clean up pending hold ${HOLD_ID}.`,
      failClaimError,
    );
  });

  it("returns stable 503 when Redis lock release fails during best-effort cleanup (Redis unavailable path)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    const redisError = new Error("Redis timed out after possibly acquiring the locks");
    seatLocks.acquireSeats.mockRejectedValue(redisError);
    // PENDING->FAILED claim succeeds; then Redis release fails inside cleanup (swallowed).
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 1 });
    const releaseError = new Error("redis release failed");
    seatLocks.releaseOwnedSeats.mockRejectedValueOnce(releaseError);

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledWith({
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(loggerError).toHaveBeenCalledTimes(2);
    expect(loggerError).toHaveBeenNthCalledWith(
      1,
      `Failed to acquire seat locks for hold ${HOLD_ID}.`,
      redisError,
    );
    expect(loggerError).toHaveBeenNthCalledWith(
      2,
      `Failed to finalize and clean up pending hold ${HOLD_ID}.`,
      releaseError,
    );
  });

  it("returns stable 503 when cleanup marker write fails after best-effort Redis release", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    seatLocks.acquireSeats.mockResolvedValue("acquired");
    const activationError = new Error("db down on activate");
    const markerWriteError = new Error("marker write failed");
    // 1) ACTIVE transition fails; 2) PENDING->FAILED claim succeeds; 3) cleanup marker write fails (swallowed)
    prisma.hold.updateMany
      .mockRejectedValueOnce(activationError)
      .mockResolvedValueOnce({ count: 1 })
      .mockRejectedValueOnce(markerWriteError);

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    // Marker write was attempted.
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      3,
      expectedLockCleanupUpdate(HOLD_ID, expect.any(Date)),
    );
    expect(loggerError).toHaveBeenCalledTimes(2);
    expect(loggerError).toHaveBeenNthCalledWith(
      1,
      `Failed to activate hold ${HOLD_ID}.`,
      activationError,
    );
    expect(loggerError).toHaveBeenNthCalledWith(
      2,
      `Failed to finalize and clean up pending hold ${HOLD_ID}.`,
      markerWriteError,
    );
  });

  it("returns stable 409 conflict when best-effort cleanup fails after Redis lock conflict", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    setupCreateRequestMocks(prisma, { seatIds: [SEAT_1] });
    seatLocks.acquireSeats.mockResolvedValue("conflict");
    const failClaimError = new Error("db down on fail claim");
    // PENDING->FAILED claim fails inside failPendingHoldAndCleanup (swallowed).
    prisma.hold.updateMany.mockRejectedValueOnce(failClaimError);

    const error = await expectProblem(
      service.createHold(
        USER_ID,
        EVENT_ID,
        { eventSeatIds: [SEAT_1], requestKey: REQUEST_KEY },
        now,
      ),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );

    expect(error.problem.detail).toBe("One or more seats cannot be held.");
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledWith({
      where: { id: HOLD_ID, status: HoldStatus.PENDING },
      data: { status: HoldStatus.FAILED },
    });
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to finalize and clean up pending hold ${HOLD_ID}.`,
      failClaimError,
    );
  });
});

describe("HoldsService.getHold", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  it("returns 404 HOLD_NOT_FOUND when hold is missing", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.getHold(USER_ID, HOLD_ID, now),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );
  });

  it("returns 404 HOLD_NOT_FOUND when hold belongs to another user (ownership enforced)", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldDetailRecord({ userId: OTHER_USER_ID }));

    await expectProblem(
      service.getHold(USER_ID, HOLD_ID, now),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );
  });

  it("returns ACTIVE hold detail when not expired and all Redis locks are owned (read-only)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt: new Date("2026-12-15T10:10:00.000Z"),
      seatIds: [SEAT_1, SEAT_2],
      priceMinor: 500,
    });
    prisma.hold.findUnique.mockResolvedValue(record);
    seatLocks.countOwnedLocks.mockResolvedValue(2);

    const result = await service.getHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.ACTIVE, serverNow: now.toISOString() }),
    );
    expect(result.totalMinor).toBe(1000);
    expect(result.currencyCode).toBe("TWD");
    expect(result.event).toMatchObject({
      slug: "jazz-night",
      title: "Jazz Night",
      startsAt: "2026-12-20T19:00:00.000Z",
      doorsAt: "2026-12-20T18:00:00.000Z",
      timeZone: "Asia/Taipei",
      venue: { name: "Blue Note", city: "Taipei" },
    });
    expect(result.seats).toEqual([
      { eventSeatId: SEAT_1, sectionName: "Floor", rowLabel: "A", seatNumber: 1, priceMinor: 500 },
      { eventSeatId: SEAT_2, sectionName: "Floor", rowLabel: "A", seatNumber: 2, priceMinor: 500 },
    ]);
    expect(result).not.toHaveProperty("bookingId");
    expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
    // read-only: no DB writes
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("reports EXPIRED (effective) when DB is ACTIVE but expiresAt <= now, without DB write", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt: new Date("2026-12-15T10:00:00.000Z"),
      seatIds: [SEAT_1],
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.getHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.EXPIRED, serverNow: now.toISOString() }),
    );
    expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("reports EXPIRED (effective) when DB is ACTIVE but Redis locks are not fully owned, without DB write", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt: new Date("2026-12-15T10:10:00.000Z"),
      seatIds: [SEAT_1, SEAT_2],
    });
    prisma.hold.findUnique.mockResolvedValue(record);
    seatLocks.countOwnedLocks.mockResolvedValue(1);

    const result = await service.getHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.EXPIRED, serverNow: now.toISOString() }),
    );
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("returns DB status as-is for non-ACTIVE holds (no Redis ownership check)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.RELEASED,
      expiresAt: new Date("2026-12-15T09:00:00.000Z"),
      seatIds: [SEAT_1],
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.getHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.RELEASED, serverNow: now.toISOString() }),
    );
    expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
  });

  it("returns consumed hold detail including bookingId", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.CONSUMED,
      seatIds: [SEAT_1],
      booking: { id: "55555555-5555-4555-8555-555555555555" },
    });
    prisma.hold.findUnique.mockResolvedValue(record);

    const result = await service.getHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual(
      expectedHoldDetailDto(record, { status: HoldStatus.CONSUMED, serverNow: now.toISOString() }),
    );
    expect(result.bookingId).toBe("55555555-5555-4555-8555-555555555555");
    expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
  });

  it("uses the same HoldDetailDto shape and values for equivalent POST and GET records", async () => {
    const post = createMocks();
    const get = createMocks();
    const record = makeHoldDetailRecord({
      status: HoldStatus.ACTIVE,
      expiresAt: new Date("2026-12-15T10:10:00.000Z"),
      seatIds: [SEAT_1, SEAT_2],
      priceMinor: 700,
      currencyCode: "USD",
      slug: "rock-show",
      eventName: "Rock Show",
      startsAt: new Date("2026-12-21T20:00:00.000Z"),
      doorsAt: new Date("2026-12-21T19:00:00.000Z"),
      timeZone: "America/New_York",
      venueName: "MSG",
      venueCity: "New York",
      rowLabel: "B",
      seatNumberStart: 10,
      sectionName: "Balcony",
    });

    // POST idempotent ACTIVE path
    post.prisma.hold.findUnique.mockResolvedValue(record);
    post.seatLocks.countOwnedLocks.mockResolvedValue(2);
    const postResult = await post.service.createHold(
      USER_ID,
      EVENT_ID,
      { eventSeatIds: [SEAT_1, SEAT_2], requestKey: REQUEST_KEY },
      now,
    );

    // GET path
    get.prisma.hold.findUnique.mockResolvedValue(record);
    get.seatLocks.countOwnedLocks.mockResolvedValue(2);
    const getResult = await get.service.getHold(USER_ID, HOLD_ID, now);

    expect(postResult).toEqual(getResult);
    expect(postResult).toEqual(
      expectedHoldDetailDto(record, {
        status: HoldStatus.ACTIVE,
        serverNow: now.toISOString(),
        totalMinor: 1400,
      }),
    );
  });
});

describe("HoldsService.releaseHold", () => {
  it("returns 404 HOLD_NOT_FOUND when hold is missing", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.releaseHold(USER_ID, HOLD_ID),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );
  });

  it("returns 404 HOLD_NOT_FOUND when hold belongs to another user (ownership enforced)", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue({
      id: HOLD_ID,
      userId: OTHER_USER_ID,
      eventId: EVENT_ID,
      status: HoldStatus.ACTIVE,
      seats: [{ eventSeatId: SEAT_1 }],
    });

    await expectProblem(
      service.releaseHold(USER_ID, HOLD_ID),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );
  });

  it("is idempotent for RELEASED holds (204 / no-op)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue({
      id: HOLD_ID,
      userId: USER_ID,
      eventId: EVENT_ID,
      status: HoldStatus.RELEASED,
      expiresAt: new Date("2026-12-15T10:10:00.000Z"),
      locksReleasedAt: new Date("2026-12-15T09:59:00.000Z"),
      seats: [{ eventSeatId: SEAT_1 }],
    });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    // Cleanup already confirmed (locksReleasedAt set) -> no Redis/DB work.
    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("retries cleanup for RELEASED holds when locksReleasedAt is null (best-effort idempotency)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({ status: HoldStatus.RELEASED }),
    );
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();
    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(1, EVENT_ID, [SEAT_1], HOLD_ID);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(2, EVENT_ID, [SEAT_1], HOLD_ID);
    // Repeated DELETE only retries the cleanup marker; it never transitions status again.
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      1,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
  });

  it("releases owned Redis keys and marks RELEASED for ACTIVE holds", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({ status: HoldStatus.ACTIVE, seatIds: [SEAT_1, SEAT_2] }),
    );
    // 1) ACTIVE->RELEASED claim; 2) locksReleasedAt marker
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      data: { status: HoldStatus.RELEASED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
  });

  it("returns 409 HOLD_NOT_RELEASABLE for PENDING holds", async () => {
    const { prisma, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue({
      id: HOLD_ID,
      userId: USER_ID,
      eventId: EVENT_ID,
      status: HoldStatus.PENDING,
      seats: [{ eventSeatId: SEAT_1 }],
    });

    await expectProblem(
      service.releaseHold(USER_ID, HOLD_ID),
      409,
      INTERNAL_ERROR_CODE.HOLD_NOT_RELEASABLE,
    );
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
  });

  it("is idempotent for EXPIRED holds and retries cleanup when locksReleasedAt is null", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({
        status: HoldStatus.EXPIRED,
        expiresAt: new Date("2026-12-15T09:00:00.000Z"),
      }),
    );
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledWith(expectedLockCleanupUpdate(HOLD_ID, now));
  });

  it("skips cleanup for EXPIRED holds when locksReleasedAt is already set", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({
        status: HoldStatus.EXPIRED,
        expiresAt: new Date("2026-12-15T09:00:00.000Z"),
        locksReleasedAt: new Date("2026-12-15T09:59:00.000Z"),
      }),
    );

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });

  it("transitions stale ACTIVE hold to EXPIRED on release and cleans up without terminal-race lookup", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({
        status: HoldStatus.ACTIVE,
        expiresAt: new Date("2026-12-15T09:59:59.000Z"),
      }),
    );
    // 1) guarded ACTIVE->EXPIRED claim succeeds; 2) cleanup marker write
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { lte: now },
      },
      data: { status: HoldStatus.EXPIRED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
  });

  it("falls back to terminal-race lookup when guarded EXPIRED claim loses (count===0)", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique
      .mockResolvedValueOnce(
        makeReleaseHoldRecord({
          status: HoldStatus.ACTIVE,
          expiresAt: new Date("2026-12-15T09:59:59.000Z"),
        }),
      )
      .mockResolvedValueOnce(
        makeReleaseHoldRecord({
          status: HoldStatus.EXPIRED,
          expiresAt: new Date("2026-12-15T09:59:59.000Z"),
        }),
      );
    // 1) guarded ACTIVE->EXPIRED claim loses; 2) cleanup marker write after terminal-race lookup
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.hold.findUnique).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID },
      select: {
        id: true,
        userId: true,
        eventId: true,
        status: true,
        locksReleasedAt: true,
        seats: { select: { eventSeatId: true } },
      },
    });
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { lte: now },
      },
      data: { status: HoldStatus.EXPIRED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
  });

  it("returns 409 HOLD_NOT_RELEASABLE for CONSUMED/FAILED holds", async () => {
    const now = new Date("2026-12-15T10:00:00.000Z");
    for (const status of [HoldStatus.CONSUMED, HoldStatus.FAILED] as const) {
      const { prisma, seatLocks, service } = createMocks();
      prisma.hold.findUnique.mockResolvedValue({
        id: HOLD_ID,
        userId: USER_ID,
        eventId: EVENT_ID,
        status,
        expiresAt: new Date("2026-12-15T09:00:00.000Z"),
        locksReleasedAt: null,
        seats: [{ eventSeatId: SEAT_1 }],
      });

      await expectProblem(
        service.releaseHold(USER_ID, HOLD_ID, now),
        409,
        INTERNAL_ERROR_CODE.HOLD_NOT_RELEASABLE,
      );

      // Non-releasable terminal states: no cleanup/transition attempted.
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
    }
  });

  it("cleans up when the guarded ACTIVE -> RELEASED claim loses the race to expiration", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique
      .mockResolvedValueOnce(makeReleaseHoldRecord({ status: HoldStatus.ACTIVE }))
      .mockResolvedValueOnce(makeReleaseHoldRecord({ status: HoldStatus.EXPIRED, expiresAt: now }));
    // 1) ACTIVE->RELEASED claim loses to expiration; 2) cleanup marker write.
    prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 }).mockResolvedValueOnce({ count: 1 });

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(prisma.hold.findUnique).toHaveBeenNthCalledWith(2, {
      where: { id: HOLD_ID },
      select: {
        id: true,
        userId: true,
        eventId: true,
        status: true,
        locksReleasedAt: true,
        seats: { select: { eventSeatId: true } },
      },
    });
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      data: { status: HoldStatus.RELEASED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
  });

  it("throws 409 HOLD_NOT_RELEASABLE when the guarded release claim loses to checkout", async () => {
    const now = new Date("2026-12-15T10:00:00.000Z");

    for (const status of [HoldStatus.CONSUMED, HoldStatus.FAILED] as const) {
      const { prisma, seatLocks, service } = createMocks();
      prisma.hold.findUnique
        .mockResolvedValueOnce(makeReleaseHoldRecord({ status: HoldStatus.ACTIVE }))
        .mockResolvedValueOnce(makeReleaseHoldRecord({ status }));
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 });

      const error = await expectProblem(
        service.releaseHold(USER_ID, HOLD_ID, now),
        409,
        INTERNAL_ERROR_CODE.HOLD_NOT_RELEASABLE,
      );

      expect(error.problem.detail).toBe("Hold cannot be released in its current state.");
      expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: {
          id: HOLD_ID,
          userId: USER_ID,
          status: HoldStatus.ACTIVE,
          expiresAt: { gt: now },
        },
        data: { status: HoldStatus.RELEASED },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    }
  });

  it("surfaces 503 and leaves the cleanup marker unset when Redis cleanup fails, then succeeds on retry", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique
      .mockResolvedValueOnce(makeReleaseHoldRecord({ status: HoldStatus.ACTIVE }))
      .mockResolvedValueOnce(makeReleaseHoldRecord({ status: HoldStatus.RELEASED }));
    const cleanupError = new Error("Redis cleanup failed");
    seatLocks.releaseOwnedSeats.mockRejectedValueOnce(cleanupError).mockResolvedValueOnce(0);
    prisma.hold.updateMany.mockResolvedValue({ count: 1 });

    const error = await expectProblem(
      service.releaseHold(USER_ID, HOLD_ID, now),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Hold was updated, but seat lock cleanup is pending.");
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      data: { status: HoldStatus.RELEASED },
    });
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to clean up terminal hold ${HOLD_ID}.`,
      cleanupError,
    );

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(1, EVENT_ID, [SEAT_1], HOLD_ID);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(2, EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
    // Retry succeeded, so no additional error log.
    expect(loggerError).toHaveBeenCalledTimes(1);
  });

  it("surfaces 503 when the cleanup marker write fails after Redis release and retries Redis safely", async () => {
    const { prisma, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    const now = new Date("2026-12-15T10:00:00.000Z");
    prisma.hold.findUnique.mockResolvedValue(
      makeReleaseHoldRecord({ status: HoldStatus.RELEASED }),
    );
    const markerWriteError = new Error("cleanup marker write failed");
    prisma.hold.updateMany.mockRejectedValueOnce(markerWriteError).mockResolvedValue({ count: 1 });

    const error = await expectProblem(
      service.releaseHold(USER_ID, HOLD_ID, now),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Hold was updated, but seat lock cleanup is pending.");
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      1,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to clean up terminal hold ${HOLD_ID}.`,
      markerWriteError,
    );

    await expect(service.releaseHold(USER_ID, HOLD_ID, now)).resolves.toBeUndefined();

    expect(prisma.hold.findUnique).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(2);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(1, EVENT_ID, [SEAT_1], HOLD_ID);
    expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(2, EVENT_ID, [SEAT_1], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(
      2,
      expectedLockCleanupUpdate(HOLD_ID, now),
    );
    expect(loggerError).toHaveBeenCalledTimes(1);
  });
});
