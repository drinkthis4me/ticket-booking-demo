import { Injectable, Logger } from "@nestjs/common";
import { Interval } from "@nestjs/schedule";
import { AppConfigService } from "@/core/config";
import { PrismaService } from "@/core/prisma/prisma.service";
import { HoldStatus } from "@/generated/prisma/client";
import { SeatLockService } from "./seat-lock.service";

const BATCH_SIZE = 100;

const PROCESS_INTERVAL_MS = 15_000;

const TERMINAL_HOLD_STATUSES = [
  HoldStatus.RELEASED,
  HoldStatus.EXPIRED,
  HoldStatus.FAILED,
  HoldStatus.CONSUMED,
] as const;

type HoldForCleanup = {
  id: string;
  eventId: string;
  seats: { eventSeatId: string }[];
};

@Injectable()
export class HoldExpirationProcessor {
  private static readonly logger = new Logger(HoldExpirationProcessor.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly seatLocks: SeatLockService,
    private readonly config: AppConfigService,
  ) {}

  @Interval(PROCESS_INTERVAL_MS)
  async handleExpirationTick(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      const now = new Date();

      await this.expireActiveHolds(now);
      await this.reconcileStalePendingHolds(now);
      await this.retryPendingLockCleanup(now);
    } catch (error) {
      this.logError("Hold expiration tick failed", error);
    } finally {
      this.running = false;
    }
  }

  /**
   * Transition expired `ACTIVE` holds to `EXPIRED`, then release their Redis locks.
   */
  private async expireActiveHolds(now: Date = new Date()): Promise<void> {
    const expiredHolds = await this.prisma.hold.findMany({
      where: {
        status: HoldStatus.ACTIVE,
        expiresAt: { lte: now },
      },
      select: {
        id: true,
        eventId: true,
        seats: { select: { eventSeatId: true } },
      },
      take: BATCH_SIZE,
      orderBy: { expiresAt: "asc" },
    });

    for (const hold of expiredHolds) {
      try {
        const result = await this.prisma.hold.updateMany({
          where: {
            id: hold.id,
            status: HoldStatus.ACTIVE,
            expiresAt: { lte: now },
          },
          data: {
            status: HoldStatus.EXPIRED,
          },
        });

        if (result.count === 0) continue;

        await this.cleanupHoldLocks(hold, now);
      } catch (error) {
        this.logError(`Failed to expire hold ${hold.id}`, error);
      }
    }
  }

  /**
   * Reconcile `PENDING` holds left behind by interrupted createHold operations.
   *
   * Fully acquired, unexpired locks allow `PENDING` -> `ACTIVE`.
   * Otherwise, transition `PENDING` -> `FAILED` before releasing owned locks.
   */
  private async reconcileStalePendingHolds(now: Date = new Date()): Promise<void> {
    const staleBefore = new Date(now.getTime() - this.config.holdPendingStaleSeconds * 1000);

    const pendingHolds = await this.prisma.hold.findMany({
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
      take: BATCH_SIZE,
      orderBy: { createdAt: "asc" },
    });

    for (const hold of pendingHolds) {
      const seatIds = hold.seats.map((seat) => seat.eventSeatId);

      try {
        const ownedCount = await this.seatLocks.countOwnedLocks(hold.eventId, seatIds, hold.id);
        const fullyOwned = seatIds.length > 0 && ownedCount === seatIds.length;
        const notExpired = hold.expiresAt > now;

        if (fullyOwned && notExpired) {
          await this.prisma.hold.updateMany({
            where: { id: hold.id, status: HoldStatus.PENDING },
            data: { status: HoldStatus.ACTIVE },
          });
          continue;
        }

        // Claim failure before releasing locks.
        const result = await this.prisma.hold.updateMany({
          where: { id: hold.id, status: HoldStatus.PENDING },
          data: { status: HoldStatus.FAILED },
        });

        if (result.count === 0) continue;

        await this.cleanupHoldLocks(hold, now);
      } catch (error) {
        this.logError(`Failed to reconcile stale pending hold ${hold.id}`, error);
      }
    }
  }

  /**
   * Retry Redis cleanup for terminal holds whose cleanup was not confirmed.
   */
  private async retryPendingLockCleanup(now: Date = new Date()): Promise<void> {
    const holds = await this.prisma.hold.findMany({
      where: {
        status: {
          in: [...TERMINAL_HOLD_STATUSES],
        },
        locksReleasedAt: null,
      },
      select: {
        id: true,
        eventId: true,
        seats: {
          select: {
            eventSeatId: true,
          },
        },
      },
      take: BATCH_SIZE,
      orderBy: {
        updatedAt: "asc",
      },
    });

    for (const hold of holds) {
      try {
        await this.cleanupHoldLocks(hold, now);
      } catch (error) {
        this.logError(`Failed to retry Redis cleanup for hold ${hold.id}`, error);
      }
    }
  }

  /**
   * Release only locks owned by this hold, then record successful cleanup.
   *
   * This method is safe to retry:
   * - Missing Redis keys are acceptable.
   * - Locks owned by another hold are never deleted.
   * - If the DB update fails after Redis cleanup, the next tick retries.
   */
  private async cleanupHoldLocks(hold: HoldForCleanup, now: Date): Promise<void> {
    const seatIds = hold.seats.map((seat) => seat.eventSeatId);

    await this.seatLocks.releaseOwnedSeats(hold.eventId, seatIds, hold.id);

    await this.prisma.hold.updateMany({
      where: {
        id: hold.id,
        status: {
          in: [...TERMINAL_HOLD_STATUSES],
        },
        locksReleasedAt: null,
      },
      data: {
        locksReleasedAt: now,
      },
    });
  }

  private logError(context: string, error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);

    HoldExpirationProcessor.logger.error(`${context}: ${message}`);
  }
}
