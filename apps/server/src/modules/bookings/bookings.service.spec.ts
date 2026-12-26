import { ProblemException } from "@/common/problem/problem.exception";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import {
  BookingStatus,
  EventSeatStatus,
  HoldStatus,
  TicketStatus,
} from "@/generated/prisma/client";
import type { SeatLockService } from "../seat-holds/seat-lock.service";
import { BookingsService } from "./bookings.service";
import type { TicketQrService } from "./ticket-qr.service";

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OTHER_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const HOLD_ID = "22222222-2222-4222-8222-222222222222";
const BOOKING_ID = "55555555-5555-4555-8555-555555555555";
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const SEAT_1 = "33333333-3333-4333-8333-333333333333";
const SEAT_2 = "44444444-4444-4444-8444-444444444444";
const TICKET_1 = "66666666-6666-4666-8666-666666666666";
const TICKET_2 = "77777777-7777-4777-8777-777777777777";

type MockPrisma = {
  hold: {
    findUnique: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };
  booking: {
    findUnique: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
  };
  $transaction: ReturnType<typeof vi.fn>;
};

type MockSeatLocks = {
  countOwnedLocks: ReturnType<typeof vi.fn>;
  releaseOwnedSeats: ReturnType<typeof vi.fn>;
};

type MockTicketQr = {
  sign: ReturnType<typeof vi.fn>;
  verify: ReturnType<typeof vi.fn>;
};

function createMocks() {
  const tx = {
    hold: {
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    booking: {
      findUnique: vi.fn(),
      create: vi.fn().mockResolvedValue({ id: BOOKING_ID }),
    },
    eventSeat: {
      updateMany: vi.fn().mockResolvedValue({ count: 2 }),
    },
  };

  const prisma: MockPrisma = {
    hold: {
      findUnique: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    booking: {
      findUnique: vi.fn(),
      count: vi.fn(),
      findMany: vi.fn(),
    },
    $transaction: vi.fn().mockImplementation(async (arg: unknown) => {
      if (typeof arg === "function") {
        return (arg as (txArg: typeof tx) => Promise<unknown>)(tx);
      }
      return Promise.all(arg as Promise<unknown>[]);
    }),
  };

  const seatLocks: MockSeatLocks = {
    countOwnedLocks: vi.fn().mockResolvedValue(2),
    releaseOwnedSeats: vi.fn().mockResolvedValue(2),
  };

  const ticketQr: MockTicketQr = {
    sign: vi.fn((ticketId: string) => `signed:${ticketId}`),
    verify: vi.fn(),
  };

  const service = new BookingsService(
    prisma as unknown as PrismaService,
    seatLocks as unknown as SeatLockService,
    ticketQr as unknown as TicketQrService,
  );

  return { prisma, tx, seatLocks, ticketQr, service };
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

function makeHoldForPurchase(
  overrides: Partial<{
    id: string;
    userId: string;
    eventId: string;
    status: HoldStatus;
    expiresAt: Date;
    booking: { id: string; status: BookingStatus } | null;
    currencyCode: string;
    seats: Array<{
      eventSeatId: string;
      status: EventSeatStatus;
      priceMinor: number;
    }>;
  }> = {},
) {
  const seats = overrides.seats ?? [
    { eventSeatId: SEAT_1, status: EventSeatStatus.AVAILABLE, priceMinor: 500 },
    { eventSeatId: SEAT_2, status: EventSeatStatus.AVAILABLE, priceMinor: 700 },
  ];

  return {
    id: overrides.id ?? HOLD_ID,
    userId: overrides.userId ?? USER_ID,
    eventId: overrides.eventId ?? EVENT_ID,
    status: overrides.status ?? HoldStatus.ACTIVE,
    expiresAt: overrides.expiresAt ?? new Date("2026-12-15T10:10:00.000Z"),
    booking: overrides.booking === undefined ? null : overrides.booking,
    event: {
      id: overrides.eventId ?? EVENT_ID,
      currencyCode: overrides.currencyCode ?? "TWD",
    },
    seats: seats.map((seat) => ({
      eventSeatId: seat.eventSeatId,
      eventSeat: {
        status: seat.status,
        priceTier: { priceMinor: seat.priceMinor },
      },
    })),
  };
}

function makeBookingDetailRecord(
  overrides: Partial<{
    id: string;
    userId: string;
    status: BookingStatus;
    totalMinor: number;
    currencyCode: string;
    createdAt: Date;
  }> = {},
) {
  return {
    id: overrides.id ?? BOOKING_ID,
    userId: overrides.userId ?? USER_ID,
    status: overrides.status ?? BookingStatus.CONFIRMED,
    totalMinor: overrides.totalMinor ?? 1200,
    currencyCode: overrides.currencyCode ?? "TWD",
    createdAt: overrides.createdAt ?? new Date("2026-12-15T10:05:00.000Z"),
    hold: {
      event: {
        slug: "jazz-night",
        name: "Jazz Night",
        startsAt: new Date("2026-12-20T19:00:00.000Z"),
        doorsAt: new Date("2026-12-20T18:00:00.000Z"),
        timeZone: "Asia/Taipei",
        venue: {
          name: "Blue Note",
          address: "No. 1 Music Rd",
          city: "Taipei",
        },
      },
    },
    seats: [
      {
        priceMinor: 500,
        eventSeat: {
          seat: {
            rowLabel: "A",
            seatNumber: 1,
            section: { name: "Floor" },
          },
        },
        ticket: {
          id: TICKET_1,
          status: TicketStatus.ACTIVE,
          issuedAt: new Date("2026-12-15T10:05:00.000Z"),
          checkedInAt: null,
        },
      },
      {
        priceMinor: 700,
        eventSeat: {
          seat: {
            rowLabel: "A",
            seatNumber: 2,
            section: { name: "Floor" },
          },
        },
        ticket: {
          id: TICKET_2,
          status: TicketStatus.USED,
          issuedAt: new Date("2026-12-15T10:05:00.000Z"),
          checkedInAt: new Date("2026-12-20T19:10:00.000Z"),
        },
      },
    ],
  };
}

function getLoggerErrorSpy(service: BookingsService) {
  return vi.spyOn(
    (service as unknown as { logger: { error: (...args: unknown[]) => unknown } }).logger,
    "error",
  );
}

describe("BookingsService.purchaseHold", () => {
  const now = new Date("2026-12-15T10:00:00.000Z");

  it("creates a CONFIRMED booking, marks seats SOLD, releases locks, and returns purchase response", async () => {
    const { prisma, tx, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    tx.hold.updateMany.mockResolvedValue({ count: 1 });
    tx.eventSeat.updateMany.mockResolvedValue({ count: 2 });
    tx.booking.create.mockResolvedValue({ id: BOOKING_ID });

    const result = await service.purchaseHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual({ bookingId: BOOKING_ID, status: "CONFIRMED" });
    expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(tx.hold.updateMany).toHaveBeenCalledWith({
      where: {
        id: HOLD_ID,
        userId: USER_ID,
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      data: { status: HoldStatus.CONSUMED },
    });
    expect(tx.eventSeat.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: [SEAT_1, SEAT_2] },
        eventId: EVENT_ID,
        status: EventSeatStatus.AVAILABLE,
      },
      data: {
        status: EventSeatStatus.SOLD,
        soldAt: now,
      },
    });
    expect(tx.booking.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        holdId: HOLD_ID,
        status: BookingStatus.CONFIRMED,
        totalMinor: 1200,
        currencyCode: "TWD",
        seats: {
          create: [
            {
              eventSeatId: SEAT_1,
              priceMinor: 500,
              ticket: { create: { status: "ACTIVE", issuedAt: now } },
            },
            {
              eventSeatId: SEAT_2,
              priceMinor: 700,
              ticket: { create: { status: "ACTIVE", issuedAt: now } },
            },
          ],
        },
      },
      select: { id: true },
    });

    expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
    expect(prisma.hold.updateMany).toHaveBeenCalledWith({
      where: {
        id: HOLD_ID,
        status: HoldStatus.CONSUMED,
        locksReleasedAt: null,
      },
      data: { locksReleasedAt: now },
    });
  });

  it("is idempotent when hold is already CONSUMED with a booking", async () => {
    const { prisma, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(
      makeHoldForPurchase({
        status: HoldStatus.CONSUMED,
        booking: { id: BOOKING_ID, status: BookingStatus.CONFIRMED },
      }),
    );

    const result = await service.purchaseHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual({ bookingId: BOOKING_ID, status: "CONFIRMED" });
    expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
  });

  it("returns 404 when hold is missing or not owned", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.purchaseHold(USER_ID, HOLD_ID, now),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );

    const { prisma: prisma2, service: service2 } = createMocks();
    prisma2.hold.findUnique.mockResolvedValue(makeHoldForPurchase({ userId: OTHER_USER_ID }));

    await expectProblem(
      service2.purchaseHold(USER_ID, HOLD_ID, now),
      404,
      INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
    );
  });

  it("returns 409 when hold is not ACTIVE / expired / released / already consumed without booking", async () => {
    const { prisma, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase({ status: HoldStatus.RELEASED }));
    await expectProblem(
      service.purchaseHold(USER_ID, HOLD_ID, now),
      409,
      INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
    );

    const { prisma: p2, service: s2 } = createMocks();
    p2.hold.findUnique.mockResolvedValue(
      makeHoldForPurchase({
        status: HoldStatus.ACTIVE,
        expiresAt: new Date("2026-12-15T09:59:59.000Z"),
      }),
    );
    const expiredError = await expectProblem(
      s2.purchaseHold(USER_ID, HOLD_ID, now),
      409,
      INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
    );
    expect(expiredError.problem.detail).toBe("Hold has expired.");

    const { prisma: p3, service: s3 } = createMocks();
    p3.hold.findUnique.mockResolvedValue(
      makeHoldForPurchase({ status: HoldStatus.CONSUMED, booking: null }),
    );
    await expectProblem(
      s3.purchaseHold(USER_ID, HOLD_ID, now),
      409,
      INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
    );
  });

  it("returns 409 when lock ownership is missing", async () => {
    const { prisma, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    seatLocks.countOwnedLocks.mockResolvedValue(1);

    const error = await expectProblem(
      service.purchaseHold(USER_ID, HOLD_ID, now),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );

    expect(error.problem.detail).toBe("One or more seats are no longer held for this reservation.");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("returns 409 when seat update count mismatches (seats not available)", async () => {
    const { prisma, tx, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    tx.hold.updateMany.mockResolvedValue({ count: 1 });
    tx.eventSeat.updateMany.mockResolvedValue({ count: 1 });

    const error = await expectProblem(
      service.purchaseHold(USER_ID, HOLD_ID, now),
      409,
      INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
    );

    expect(error.problem.detail).toBe("One or more seats are no longer available.");
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it("returns existing booking when a unique constraint race happens (P2002)", async () => {
    const { prisma, tx, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    tx.hold.updateMany.mockResolvedValue({ count: 1 });
    tx.eventSeat.updateMany.mockResolvedValue({ count: 2 });
    tx.booking.create.mockRejectedValue(
      Object.assign(new Error("Unique constraint"), { code: "P2002" }),
    );
    prisma.booking.findUnique.mockResolvedValue({ id: BOOKING_ID });

    const result = await service.purchaseHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual({ bookingId: BOOKING_ID, status: "CONFIRMED" });
    expect(prisma.booking.findUnique).toHaveBeenCalledWith({
      where: { holdId: HOLD_ID },
      select: { id: true },
    });
    // Cleanup is not run because the tx threw before commit.
    expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
  });

  it("propagates Redis lock check failures as 503 ProblemException", async () => {
    const { prisma, seatLocks, service } = createMocks();
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    seatLocks.countOwnedLocks.mockRejectedValue(
      new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      }),
    );

    await expectProblem(
      service.purchaseHold(USER_ID, HOLD_ID, now),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("logs but does not fail the purchase when post-commit cleanup fails", async () => {
    const { prisma, tx, seatLocks, service } = createMocks();
    const loggerError = getLoggerErrorSpy(service);
    prisma.hold.findUnique.mockResolvedValue(makeHoldForPurchase());
    tx.hold.updateMany.mockResolvedValue({ count: 1 });
    tx.eventSeat.updateMany.mockResolvedValue({ count: 2 });
    tx.booking.create.mockResolvedValue({ id: BOOKING_ID });
    const cleanupError = new Error("redis release failed");
    seatLocks.releaseOwnedSeats.mockRejectedValue(cleanupError);

    const result = await service.purchaseHold(USER_ID, HOLD_ID, now);

    expect(result).toEqual({ bookingId: BOOKING_ID, status: "CONFIRMED" });
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      `Failed to release locks after purchase for hold ${HOLD_ID}.`,
      cleanupError,
    );
    // locksReleasedAt marker write is skipped because releaseOwnedSeats threw first.
    expect(prisma.hold.updateMany).not.toHaveBeenCalled();
  });
});

describe("BookingsService.listBookings", () => {
  it("maps fields correctly and computes pagination", async () => {
    const { prisma, service } = createMocks();
    prisma.booking.count.mockResolvedValue(12);
    prisma.booking.findMany.mockResolvedValue([
      {
        id: BOOKING_ID,
        status: BookingStatus.CONFIRMED,
        totalMinor: 1200,
        currencyCode: "TWD",
        createdAt: new Date("2026-12-15T10:05:00.000Z"),
        _count: { seats: 2 },
        hold: {
          event: {
            name: "Jazz Night",
            slug: "jazz-night",
            startsAt: new Date("2026-12-20T19:00:00.000Z"),
            timeZone: "Asia/Taipei",
            venue: { name: "Blue Note", city: "Taipei" },
          },
        },
      },
    ]);

    const result = await service.listBookings(USER_ID, { page: 2, pageSize: 5 });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.booking.count).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: { createdAt: "desc" },
      skip: 5,
      take: 5,
      select: {
        id: true,
        status: true,
        totalMinor: true,
        currencyCode: true,
        createdAt: true,
        _count: { select: { seats: true } },
        hold: {
          select: {
            event: {
              select: {
                name: true,
                slug: true,
                startsAt: true,
                timeZone: true,
                venue: { select: { name: true, city: true } },
              },
            },
          },
        },
      },
    });

    expect(result).toEqual({
      items: [
        {
          id: BOOKING_ID,
          status: "CONFIRMED",
          event: {
            title: "Jazz Night",
            slug: "jazz-night",
            startsAt: "2026-12-20T19:00:00.000Z",
            timeZone: "Asia/Taipei",
            venueName: "Blue Note",
            city: "Taipei",
          },
          ticketCount: 2,
          totalMinor: 1200,
          currencyCode: "TWD",
          createdAt: "2026-12-15T10:05:00.000Z",
        },
      ],
      pagination: {
        page: 2,
        pageSize: 5,
        totalItems: 12,
        totalPages: 3,
      },
    });
  });
});

describe("BookingsService.getBookingDetail", () => {
  it("maps booking detail and signs ticket qr payloads", async () => {
    const { prisma, ticketQr, service } = createMocks();
    prisma.booking.findUnique.mockResolvedValue(makeBookingDetailRecord());
    ticketQr.sign.mockImplementation((ticketId: string) => `signed:${ticketId}`);

    const result = await service.getBookingDetail(USER_ID, BOOKING_ID);

    expect(prisma.booking.findUnique).toHaveBeenCalledWith({
      where: { id: BOOKING_ID },
      include: expect.objectContaining({
        hold: expect.any(Object),
        seats: expect.any(Object),
      }),
    });
    expect(ticketQr.sign).toHaveBeenCalledTimes(2);
    expect(ticketQr.sign).toHaveBeenNthCalledWith(1, TICKET_1);
    expect(ticketQr.sign).toHaveBeenNthCalledWith(2, TICKET_2);

    expect(result).toEqual({
      id: BOOKING_ID,
      status: "CONFIRMED",
      createdAt: "2026-12-15T10:05:00.000Z",
      event: {
        title: "Jazz Night",
        slug: "jazz-night",
        startsAt: "2026-12-20T19:00:00.000Z",
        doorsAt: "2026-12-20T18:00:00.000Z",
        timeZone: "Asia/Taipei",
        venue: {
          name: "Blue Note",
          address: "No. 1 Music Rd",
          city: "Taipei",
        },
      },
      seats: [
        {
          ticketId: TICKET_1,
          sectionName: "Floor",
          rowLabel: "A",
          seatNumber: 1,
          priceMinor: 500,
          ticket: {
            status: TicketStatus.ACTIVE,
            qrPayload: `signed:${TICKET_1}`,
            issuedAt: "2026-12-15T10:05:00.000Z",
            checkedInAt: undefined,
          },
        },
        {
          ticketId: TICKET_2,
          sectionName: "Floor",
          rowLabel: "A",
          seatNumber: 2,
          priceMinor: 700,
          ticket: {
            status: TicketStatus.USED,
            qrPayload: `signed:${TICKET_2}`,
            issuedAt: "2026-12-15T10:05:00.000Z",
            checkedInAt: "2026-12-20T19:10:00.000Z",
          },
        },
      ],
      totalMinor: 1200,
      currencyCode: "TWD",
    });
  });

  it("returns 404 when booking is missing or not owned", async () => {
    const { prisma, service } = createMocks();
    prisma.booking.findUnique.mockResolvedValue(null);

    await expectProblem(
      service.getBookingDetail(USER_ID, BOOKING_ID),
      404,
      INTERNAL_ERROR_CODE.BOOKING_NOT_FOUND,
    );

    const { prisma: p2, service: s2 } = createMocks();
    p2.booking.findUnique.mockResolvedValue(makeBookingDetailRecord({ userId: OTHER_USER_ID }));

    await expectProblem(
      s2.getBookingDetail(USER_ID, BOOKING_ID),
      404,
      INTERNAL_ERROR_CODE.BOOKING_NOT_FOUND,
    );
  });
});
