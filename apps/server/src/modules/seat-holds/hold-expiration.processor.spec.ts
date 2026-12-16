import type { AppConfigService } from "@/core/config";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HoldStatus } from "@/generated/prisma/client";
import { HoldExpirationProcessor } from "./hold-expiration.processor";
import type { SeatLockService } from "./seat-lock.service";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const HOLD_ID = "22222222-2222-4222-8222-222222222222";
const HOLD_ID_2 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SEAT_1 = "33333333-3333-4333-8333-333333333333";
const SEAT_2 = "44444444-4444-4444-8444-444444444444";

const TERMINAL_STATUSES = [
  HoldStatus.RELEASED,
  HoldStatus.EXPIRED,
  HoldStatus.FAILED,
  HoldStatus.CONSUMED,
] as const;

type MockPrisma = {
  hold: {
    findMany: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };
};

type MockSeatLocks = {
  releaseOwnedSeats: ReturnType<typeof vi.fn>;
  countOwnedLocks: ReturnType<typeof vi.fn>;
};

type MockConfig = {
  holdPendingStaleSeconds: number;
};

function createMocks(): {
  prisma: MockPrisma;
  seatLocks: MockSeatLocks;
  config: MockConfig;
  processor: HoldExpirationProcessor;
} {
  const prisma: MockPrisma = {
    hold: {
      findMany: vi.fn().mockResolvedValue([]),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const seatLocks: MockSeatLocks = {
    releaseOwnedSeats: vi.fn().mockResolvedValue(0),
    countOwnedLocks: vi.fn().mockResolvedValue(0),
  };
  const config: MockConfig = {
    holdPendingStaleSeconds: 30,
  };

  return {
    prisma,
    seatLocks,
    config,
    processor: new HoldExpirationProcessor(
      prisma as unknown as PrismaService,
      seatLocks as unknown as SeatLockService,
      config as unknown as AppConfigService,
    ),
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function getLoggerErrorSpy() {
  return vi
    .spyOn(
      (HoldExpirationProcessor as unknown as { logger: { error: (...args: unknown[]) => unknown } })
        .logger,
      "error",
    )
    .mockImplementation(() => undefined);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("HoldExpirationProcessor", () => {
  describe("expireActiveHolds", () => {
    it("active hold has expired -> transitions ACTIVE to EXPIRED then releases locks and marks cleanup", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          seats: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
        },
      ]);

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      expect(prisma.hold.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.findMany).toHaveBeenCalledWith({
        where: {
          status: HoldStatus.ACTIVE,
          expiresAt: { lte: now },
        },
        select: {
          id: true,
          eventId: true,
          seats: { select: { eventSeatId: true } },
        },
        take: 100,
        orderBy: { expiresAt: "asc" },
      });
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: { id: HOLD_ID, status: HoldStatus.ACTIVE, expiresAt: { lte: now } },
        data: { status: HoldStatus.EXPIRED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
        where: {
          id: HOLD_ID,
          status: { in: [...TERMINAL_STATUSES] },
          locksReleasedAt: null,
        },
        data: { locksReleasedAt: now },
      });
    });

    it("active hold has not expired -> does nothing (no transition or cleanup)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([]);

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      expect(prisma.hold.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
    });

    it("conditional transition loses race (updateMany count 0) -> does not release locks", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
      ]);
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 });

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledWith({
        where: { id: HOLD_ID, status: HoldStatus.ACTIVE, expiresAt: { lte: now } },
        data: { status: HoldStatus.EXPIRED },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    });

    it("redis cleanup fails -> keeps locksReleasedAt null, logs error, and retries on next cleanup pass", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
      ]);
      seatLocks.releaseOwnedSeats.mockRejectedValueOnce(new Error("redis down"));

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      // Status transition committed, but cleanup marker not written.
      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledWith({
        where: { id: HOLD_ID, status: HoldStatus.ACTIVE, expiresAt: { lte: now } },
        data: { status: HoldStatus.EXPIRED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
      expect(loggerError).toHaveBeenCalledWith("Failed to expire hold " + HOLD_ID + ": redis down");

      // Next tick/retry pass would see locksReleasedAt still null.
      prisma.hold.findMany.mockResolvedValueOnce([
        { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
      ]);
      seatLocks.releaseOwnedSeats.mockResolvedValueOnce(1);
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
      ).retryPendingLockCleanup(now);

      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(2);
      expect(prisma.hold.updateMany).toHaveBeenLastCalledWith({
        where: {
          id: HOLD_ID,
          status: { in: [...TERMINAL_STATUSES] },
          locksReleasedAt: null,
        },
        data: { locksReleasedAt: now },
      });
    });

    it("db transition fails -> does not release locks and logs error", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
      ]);
      prisma.hold.updateMany.mockRejectedValueOnce(new Error("db down"));

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(loggerError).toHaveBeenCalledWith("Failed to expire hold " + HOLD_ID + ": db down");
    });

    it("no expired holds -> no cleanup calls", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([]);

      await (
        processor as unknown as { expireActiveHolds: (now: Date) => Promise<void> }
      ).expireActiveHolds(now);

      expect(prisma.hold.findMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    });
  });

  describe("reconcileStalePendingHolds", () => {
    it("all Redis locks owned and hold valid (expiresAt>now) -> PENDING to ACTIVE with no cleanup", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      const staleBefore = new Date("2026-12-15T10:09:30.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(2);

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.findMany).toHaveBeenCalledWith({
        where: {
          status: HoldStatus.PENDING,
          createdAt: { lte: staleBefore },
        },
        select: {
          id: true,
          eventId: true,
          expiresAt: true,
          seats: { select: { eventSeatId: true } },
        },
        take: 100,
        orderBy: { createdAt: "asc" },
      });
      expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledWith({
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.ACTIVE },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    });

    it("some locks missing -> PENDING to FAILED, cleans up owned locks and marks cleanup", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(1);
      prisma.hold.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.FAILED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
        where: {
          id: HOLD_ID,
          status: { in: [...TERMINAL_STATUSES] },
          locksReleasedAt: null,
        },
        data: { locksReleasedAt: now },
      });
    });

    it("no locks owned -> PENDING to FAILED and cleanup runs (zero-owned case)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(0);
      prisma.hold.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.FAILED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);
    });

    it("no locks owned and zero seats -> PENDING to FAILED (fullyOwned false edge case)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(0);
      prisma.hold.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.FAILED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [], HOLD_ID);
    });

    it("hold already expired -> PENDING to FAILED and cleanup runs even if locks are fully owned", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:00:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(1);
      prisma.hold.updateMany
        .mockResolvedValueOnce({ count: 1 })
        .mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.FAILED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
    });

    it("conditional activation loses race -> does not overwrite newer state and does not clean up", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(1);
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledWith({
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.ACTIVE },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    });

    it("conditional failure transition loses race -> does not overwrite newer state or clean up", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(0);
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 0 });

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledWith({
        where: { id: HOLD_ID, status: HoldStatus.PENDING },
        data: { status: HoldStatus.FAILED },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
    });

    it("redis ownership check fails -> leaves hold PENDING for retry (no status update, no cleanup)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockRejectedValueOnce(new Error("redis down"));

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(seatLocks.countOwnedLocks).toHaveBeenCalledWith(EVENT_ID, [SEAT_1], HOLD_ID);
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(loggerError).toHaveBeenCalledWith(
        "Failed to reconcile stale pending hold " + HOLD_ID + ": redis down",
      );
    });

    it("db transition fails -> leaves for later reconciliation attempt (no cleanup)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        {
          id: HOLD_ID,
          eventId: EVENT_ID,
          expiresAt: new Date("2026-12-15T10:20:00.000Z"),
          seats: [{ eventSeatId: SEAT_1 }],
        },
      ]);
      seatLocks.countOwnedLocks.mockResolvedValueOnce(1);
      prisma.hold.updateMany.mockRejectedValueOnce(new Error("db down"));

      await (
        processor as unknown as { reconcileStalePendingHolds: (now: Date) => Promise<void> }
      ).reconcileStalePendingHolds(now);

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(loggerError).toHaveBeenCalledWith(
        "Failed to reconcile stale pending hold " + HOLD_ID + ": db down",
      );
    });
  });

  describe("retryPendingLockCleanup", () => {
    it.each([
      ["FAILED", HoldStatus.FAILED],
      ["EXPIRED", HoldStatus.EXPIRED],
      ["RELEASED", HoldStatus.RELEASED],
      ["CONSUMED", HoldStatus.CONSUMED],
    ] as const)(
      "%s hold with null marker -> releases owned locks and sets cleanup timestamp",
      async (_label, status) => {
        const { prisma, seatLocks, processor } = createMocks();
        const now = new Date("2026-12-15T10:10:00.000Z");
        prisma.hold.findMany.mockResolvedValueOnce([
          {
            id: HOLD_ID,
            eventId: EVENT_ID,
            seats: [{ eventSeatId: SEAT_1 }, { eventSeatId: SEAT_2 }],
          },
        ]);

        await (
          processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
        ).retryPendingLockCleanup(now);

        expect(prisma.hold.findMany).toHaveBeenCalledWith({
          where: {
            status: { in: [...TERMINAL_STATUSES] },
            locksReleasedAt: null,
          },
          select: {
            id: true,
            eventId: true,
            seats: { select: { eventSeatId: true } },
          },
          take: 100,
          orderBy: { updatedAt: "asc" },
        });
        // The query returns the hold regardless of which terminal status it has; we model that.
        expect(status).toBeDefined();
        expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
        expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(
          EVENT_ID,
          [SEAT_1, SEAT_2],
          HOLD_ID,
        );
        expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
        expect(prisma.hold.updateMany).toHaveBeenCalledWith({
          where: {
            id: HOLD_ID,
            status: { in: [...TERMINAL_STATUSES] },
            locksReleasedAt: null,
          },
          data: { locksReleasedAt: now },
        });
      },
    );

    it("marker already set -> does nothing (query filters null marker, no release)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const now = new Date("2026-12-15T10:10:00.000Z");
      // DB would not return a hold with locksReleasedAt set because query filters for null.
      prisma.hold.findMany.mockResolvedValueOnce([]);

      await (
        processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
      ).retryPendingLockCleanup(now);

      expect(prisma.hold.findMany).toHaveBeenCalledWith({
        where: {
          status: { in: [...TERMINAL_STATUSES] },
          locksReleasedAt: null,
        },
        select: {
          id: true,
          eventId: true,
          seats: { select: { eventSeatId: true } },
        },
        take: 100,
        orderBy: { updatedAt: "asc" },
      });
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
    });

    it("redis cleanup fails -> marker stays null and error is logged", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      prisma.hold.findMany.mockResolvedValueOnce([
        { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
      ]);
      seatLocks.releaseOwnedSeats.mockRejectedValueOnce(new Error("redis down"));

      await (
        processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
      ).retryPendingLockCleanup(now);

      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
      expect(loggerError).toHaveBeenCalledWith(
        "Failed to retry Redis cleanup for hold " + HOLD_ID + ": redis down",
      );
    });

    it("timestamp update fails -> next run retries cleanup (call twice, second succeeds)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      const now = new Date("2026-12-15T10:10:00.000Z");
      const hold = { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] };

      // First run: release succeeds but marker write fails.
      prisma.hold.findMany.mockResolvedValueOnce([hold]);
      seatLocks.releaseOwnedSeats.mockResolvedValueOnce(1);
      prisma.hold.updateMany.mockRejectedValueOnce(new Error("db write failed"));

      await (
        processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
      ).retryPendingLockCleanup(now);

      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(1);
      expect(loggerError).toHaveBeenCalledWith(
        "Failed to retry Redis cleanup for hold " + HOLD_ID + ": db write failed",
      );

      // Second run: same hold still visible (locksReleasedAt still null), cleanup succeeds.
      prisma.hold.findMany.mockResolvedValueOnce([hold]);
      seatLocks.releaseOwnedSeats.mockResolvedValueOnce(1);
      prisma.hold.updateMany.mockResolvedValueOnce({ count: 1 });

      await (
        processor as unknown as { retryPendingLockCleanup: (now: Date) => Promise<void> }
      ).retryPendingLockCleanup(now);

      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(2);
      expect(seatLocks.releaseOwnedSeats).toHaveBeenNthCalledWith(2, EVENT_ID, [SEAT_1], HOLD_ID);
      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(2);
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
        where: {
          id: HOLD_ID,
          status: { in: [...TERMINAL_STATUSES] },
          locksReleasedAt: null,
        },
        data: { locksReleasedAt: now },
      });
    });
  });

  describe("handleExpirationTick (process-level)", () => {
    it("handles empty batches (all findMany return [])", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      prisma.hold.findMany.mockResolvedValue([]);

      await processor.handleExpirationTick();

      // expireActiveHolds + reconcileStalePendingHolds + retryPendingLockCleanup each query once.
      expect(prisma.hold.findMany).toHaveBeenCalledTimes(3);
      expect(prisma.hold.updateMany).not.toHaveBeenCalled();
      expect(seatLocks.releaseOwnedSeats).not.toHaveBeenCalled();
      expect(seatLocks.countOwnedLocks).not.toHaveBeenCalled();
      expect((processor as unknown as { running: boolean }).running).toBe(false);
    });

    it("respects batch size (all findMany calls include take: 100)", async () => {
      const { prisma, processor } = createMocks();
      prisma.hold.findMany.mockResolvedValue([]);

      await processor.handleExpirationTick();

      expect(prisma.hold.findMany).toHaveBeenCalledTimes(3);
      for (const call of prisma.hold.findMany.mock.calls) {
        expect(call[0]).toEqual(expect.objectContaining({ take: 100 }));
      }

      // Also verify specific ordering/filters per query.
      expect(prisma.hold.findMany).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: expect.objectContaining({ status: HoldStatus.ACTIVE }),
          take: 100,
          orderBy: { expiresAt: "asc" },
        }),
      );
      expect(prisma.hold.findMany).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          where: expect.objectContaining({ status: HoldStatus.PENDING }),
          take: 100,
          orderBy: { createdAt: "asc" },
        }),
      );
      expect(prisma.hold.findMany).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: [...TERMINAL_STATUSES] },
            locksReleasedAt: null,
          }),
          take: 100,
          orderBy: { updatedAt: "asc" },
        }),
      );
    });

    it("continues after individual failures (one hold errors, others still processed)", async () => {
      const { prisma, seatLocks, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-15T10:10:00.000Z"));

      // expireActiveHolds returns two holds: first fails on transition, second succeeds.
      prisma.hold.findMany
        .mockResolvedValueOnce([
          { id: HOLD_ID, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_1 }] },
          { id: HOLD_ID_2, eventId: EVENT_ID, seats: [{ eventSeatId: SEAT_2 }] },
        ])
        // reconcileStalePendingHolds
        .mockResolvedValueOnce([])
        // retryPendingLockCleanup
        .mockResolvedValueOnce([]);

      prisma.hold.updateMany
        // first hold: transition throws
        .mockRejectedValueOnce(new Error("db transient"))
        // second hold: transition succeeds
        .mockResolvedValueOnce({ count: 1 })
        // second hold: cleanup marker write succeeds
        .mockResolvedValueOnce({ count: 1 });

      await processor.handleExpirationTick();

      expect(prisma.hold.updateMany).toHaveBeenCalledTimes(3);
      // First hold attempted transition.
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(1, {
        where: {
          id: HOLD_ID,
          status: HoldStatus.ACTIVE,
          expiresAt: { lte: new Date("2026-12-15T10:10:00.000Z") },
        },
        data: { status: HoldStatus.EXPIRED },
      });
      // Second hold still transitioned and cleaned up.
      expect(prisma.hold.updateMany).toHaveBeenNthCalledWith(2, {
        where: {
          id: HOLD_ID_2,
          status: HoldStatus.ACTIVE,
          expiresAt: { lte: new Date("2026-12-15T10:10:00.000Z") },
        },
        data: { status: HoldStatus.EXPIRED },
      });
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledTimes(1);
      expect(seatLocks.releaseOwnedSeats).toHaveBeenCalledWith(EVENT_ID, [SEAT_2], HOLD_ID_2);
      expect(loggerError).toHaveBeenCalledWith(
        "Failed to expire hold " + HOLD_ID + ": db transient",
      );
      // Tick completed normally (other phases ran).
      expect(prisma.hold.findMany).toHaveBeenCalledTimes(3);
      expect((processor as unknown as { running: boolean }).running).toBe(false);
    });

    it("prevents overlapping execution (two concurrent ticks, second skips while running)", async () => {
      const { prisma, processor } = createMocks();
      const deferred = createDeferred<unknown[]>();
      // Make the first phase's findMany hang so the first tick is still "running".
      prisma.hold.findMany.mockImplementationOnce(() => deferred.promise);
      // Subsequent calls (if any) should return empty.
      prisma.hold.findMany.mockResolvedValue([]);

      const firstTick = processor.handleExpirationTick();
      // Let the first tick reach the awaited findMany.
      await Promise.resolve();
      await Promise.resolve();

      const secondTick = processor.handleExpirationTick();
      await secondTick;

      // Second tick should have skipped entirely.
      expect(prisma.hold.findMany).toHaveBeenCalledTimes(1);
      expect((processor as unknown as { running: boolean }).running).toBe(true);

      deferred.resolve([]);
      await firstTick;

      expect((processor as unknown as { running: boolean }).running).toBe(false);
      // After first completes, all three phases ran (first findMany was the hanging one).
      expect(prisma.hold.findMany).toHaveBeenCalledTimes(3);
    });

    it("resets running guard after failure (tick that throws still allows a later tick to run)", async () => {
      const { prisma, processor } = createMocks();
      const loggerError = getLoggerErrorSpy();

      prisma.hold.findMany.mockRejectedValueOnce(new Error("db unavailable"));
      await processor.handleExpirationTick();

      expect(loggerError).toHaveBeenCalledWith("Hold expiration tick failed: db unavailable");
      expect((processor as unknown as { running: boolean }).running).toBe(false);

      // Next tick should run normally.
      prisma.hold.findMany.mockResolvedValue([]);
      await processor.handleExpirationTick();

      expect(prisma.hold.findMany).toHaveBeenCalledTimes(4); // 1 failed + 3 successful phases
      expect((processor as unknown as { running: boolean }).running).toBe(false);
    });
  });
});
