import { Injectable, Logger } from "@nestjs/common";
import {
  INTERNAL_ERROR_CODE,
  type CreateHoldRequestDto,
  type HoldDetailDto,
  type HoldStatusDto,
} from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { AppConfigService } from "@/core/config";
import { PrismaService } from "@/core/prisma/prisma.service";
import { EventSeatStatus, EventStatus, HoldStatus, type Prisma } from "@/generated/prisma/client";
import { SeatLockService } from "./seat-lock.service";

type HoldForDetail = Prisma.HoldGetPayload<{
  include: {
    event: {
      select: {
        id: true;
        slug: true;
        name: true;
        startsAt: true;
        doorsAt: true;
        timeZone: true;
        currencyCode: true;
        venue: { select: { name: true; city: true } };
      };
    };
    seats: {
      select: {
        eventSeatId: true;
        eventSeat: {
          select: {
            priceTier: { select: { priceMinor: true } };
            seat: {
              select: {
                rowLabel: true;
                seatNumber: true;
                section: { select: { name: true } };
              };
            };
          };
        };
      };
    };
    booking: { select: { id: true } };
  };
}>;

type HoldOwnershipCheckRecord = {
  id: string;
  eventId: string;
  status: HoldStatus;
  expiresAt: Date;
  seats: { eventSeatId: string }[];
};

type HoldForLockCleanup = {
  id: string;
  eventId: string;
  seats: { eventSeatId: string }[];
};

type HoldForRelease = HoldForLockCleanup & {
  userId: string;
  status: HoldStatus;
  expiresAt: Date;
  locksReleasedAt: Date | null;
};

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function normalizeSeatIds(ids: string[]): string[] {
  return [...ids].sort();
}

function sameSeatSet(a: string[], b: string[]): boolean {
  const left = normalizeSeatIds(a);
  const right = normalizeSeatIds(b);

  if (left.length !== right.length) return false;

  return left.every((value, index) => value === right[index]);
}

function isTerminalHoldStatus(status: HoldStatus): boolean {
  return (
    status === HoldStatus.RELEASED ||
    status === HoldStatus.EXPIRED ||
    status === HoldStatus.FAILED ||
    status === HoldStatus.CONSUMED
  );
}

@Injectable()
export class HoldsService {
  private readonly logger = new Logger(HoldsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly seatLocks: SeatLockService,
    private readonly config: AppConfigService,
  ) {}

  // [POST] /events/:eventId/holds
  async createHold(
    userId: string,
    eventId: string,
    dto: CreateHoldRequestDto,
    now: Date = new Date(),
  ): Promise<HoldDetailDto> {
    if (dto.eventSeatIds.length > this.config.holdMaxSeats) {
      throw new ProblemException({
        status: 400,
        code: INTERNAL_ERROR_CODE.INVALID_HOLD_REQUEST,
        detail: `You can hold at most ${this.config.holdMaxSeats} seats per request.`,
      });
    }

    const requestedSeatIds = dto.eventSeatIds;

    // 1. Idempotency check.
    const existing = await this.findHoldByRequestKey(userId, dto.requestKey);
    if (existing) {
      return this.handleExistingHoldForCreate(existing, eventId, requestedSeatIds, now);
    }

    // 2. Validate event and sales eligibility.
    await this.assertEventHoldable(eventId, now);

    // 3. Validate requested seats against PostgreSQL.
    const eventSeats = await this.prisma.eventSeat.findMany({
      where: { id: { in: requestedSeatIds }, eventId },
      select: {
        id: true,
        status: true,
      },
    });

    if (
      eventSeats.length !== requestedSeatIds.length ||
      eventSeats.some((seat) => seat.status !== EventSeatStatus.AVAILABLE)
    ) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
        detail: "One or more seats cannot be held.",
      });
    }

    const expiresAt = new Date(now.getTime() + this.config.holdTtlSeconds * 1000);

    // 4. Create a PENDING hold and its seat records.
    let hold: {
      id: string;
      eventId: string;
      expiresAt: Date;
      seats: { eventSeatId: string }[];
    };

    try {
      hold = await this.prisma.$transaction(async (tx) => {
        return await tx.hold.create({
          data: {
            userId,
            eventId,
            requestKey: dto.requestKey,
            status: HoldStatus.PENDING,
            expiresAt,
            seats: {
              create: requestedSeatIds.map((eventSeatId) => ({ eventSeatId })),
            },
          },
          select: {
            id: true,
            eventId: true,
            expiresAt: true,
            seats: {
              select: { eventSeatId: true },
            },
          },
        });
      });
    } catch (error) {
      // Another request may have created the same idempotency key.
      if (isUniqueConstraintError(error)) {
        const raced = await this.findHoldByRequestKey(userId, dto.requestKey);

        if (raced) {
          return this.handleExistingHoldForCreate(raced, eventId, requestedSeatIds, now);
        }
      }

      throw error;
    }

    // 5. Acquire all Redis locks atomically.
    let lockResult: "acquired" | "conflict";

    try {
      lockResult = await this.seatLocks.acquireSeats(
        eventId,
        requestedSeatIds,
        hold.id,
        this.config.holdTtlSeconds,
      );
    } catch (error) {
      this.logger.error(`Failed to acquire seat locks for hold ${hold.id}.`, error);

      // The Redis operation may have succeeded even if the client timed out.
      // Mark the hold terminal, then attempt ownership-checked cleanup.
      await this.failPendingHoldAndCleanup(hold);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      });
    }

    if (lockResult === "conflict") {
      await this.failPendingHoldAndCleanup(hold);

      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
        detail: "One or more seats cannot be held.",
      });
    }

    // 6. Activate the hold after Redis acquisition succeeds.
    let activatedCount: number;

    try {
      const result = await this.prisma.hold.updateMany({
        where: { id: hold.id, status: HoldStatus.PENDING },
        data: { status: HoldStatus.ACTIVE },
      });

      activatedCount = result.count;
    } catch (error) {
      this.logger.error(`Failed to activate hold ${hold.id}.`, error);

      // PostgreSQL failed after Redis successful acquisition.
      // Attempt to move `PENDING` -> `FAILED` and release owned locks.
      await this.failPendingHoldAndCleanup(hold);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      });
    }

    if (activatedCount !== 1) {
      // Another operation may have resolved this PENDING hold.
      // Only clean up if it is now terminal.
      await this.cleanupIfTerminal(hold);

      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
        detail: "Hold could not be activated.",
      });

      // If Redis cleanup fails and the database status update also fails,
      // a recovery worker should inspect stale `PENDING` holds and reconcile their Redis locks.
    }

    // 7. Return the confirmed hold with the same checkout payload as GET.
    const holdForDetail = await this.loadHoldForDetail(hold.id);

    if (!holdForDetail) {
      throw new Error(`Activated hold ${hold.id} could not be loaded.`);
    }

    return this.toHoldDetailDto(holdForDetail, HoldStatus.ACTIVE, now);
  }

  // [GET] /holds/:holdId
  async getHold(userId: string, holdId: string, now: Date = new Date()): Promise<HoldDetailDto> {
    const hold = await this.loadHoldForDetail(holdId);

    if (!hold || hold.userId !== userId) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
        detail: "Hold was not found.",
      });
    }

    const effectiveStatus = await this.computeEffectiveStatus(hold, now);

    return this.toHoldDetailDto(hold, effectiveStatus, now);
  }

  // [DELETE] /holds/:holdId
  async releaseHold(userId: string, holdId: string, now: Date = new Date()): Promise<void> {
    const hold = await this.prisma.hold.findUnique({
      where: { id: holdId },
      select: {
        id: true,
        userId: true,
        eventId: true,
        status: true,
        expiresAt: true,
        locksReleasedAt: true,
        seats: { select: { eventSeatId: true } },
      },
    });

    if (!hold || hold.userId !== userId) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
        detail: "Hold was not found.",
      });
    }

    // A repeated DELETE must retry Redis cleanup in case the Redis failed.
    // Also retry cleanup if the previous attempt failed.
    if (hold.status === HoldStatus.RELEASED || hold.status === HoldStatus.EXPIRED) {
      await this.cleanupTerminalHold(hold, now);
      return;
    }

    if (hold.status !== HoldStatus.ACTIVE) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_RELEASABLE,
        detail: "Hold cannot be released in its current state.",
      });
    }

    // The database status is stale. The hold is no longer valid according to its expiration time.
    // Expired hold should transition to `EXPIRED`, not `RELEASED`.
    if (hold.expiresAt <= now) {
      // Claim the state transition in PostgreSQL first to avoid release races.
      const result = await this.prisma.hold.updateMany({
        where: {
          id: holdId,
          userId,
          status: HoldStatus.ACTIVE,
          expiresAt: { lte: now },
        },
        data: {
          status: HoldStatus.EXPIRED,
        },
      });

      if (result.count === 1) {
        await this.cleanupTerminalHold(hold, now);
        return;
      }

      // Another operation won the state transition.
      await this.cleanupIfTerminalForRelease(holdId, userId, now);
      return;
    }

    // Claim the `ACTIVE` -> `RELEASED` transition in PostgreSQL (not expired).
    // The expiration condition prevents a stale request from releasing
    // a hold that expired between the initial read and this update.
    const result = await this.prisma.hold.updateMany({
      where: {
        id: holdId,
        userId,
        status: HoldStatus.ACTIVE,
        expiresAt: { gt: now },
      },
      data: {
        status: HoldStatus.RELEASED,
      },
    });

    if (result.count === 1) {
      await this.cleanupTerminalHold(hold, now);
      return;
    }

    // Checkout, expiration, or another release may have won.
    await this.cleanupIfTerminalForRelease(holdId, userId, now);
  }

  private async handleExistingHoldForCreate(
    existing: HoldForDetail,
    eventId: string,
    requestedSeatIds: string[],
    now: Date,
  ): Promise<HoldDetailDto> {
    const existingSeatIds = existing.seats.map((seat) => seat.eventSeatId);

    if (existing.eventId !== eventId || !sameSeatSet(existingSeatIds, requestedSeatIds)) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.IDEMPOTENCY_KEY_REUSED,
        detail: "This request key was already used with a different request.",
      });
    }

    if (existing.status === HoldStatus.ACTIVE) {
      const effectiveStatus = await this.computeEffectiveStatus(existing, now);

      return this.toHoldDetailDto(existing, effectiveStatus, now);
    }

    if (existing.status === HoldStatus.PENDING) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.HOLD_REQUEST_IN_PROGRESS,
        detail: "A hold request with this key is already in progress.",
      });
    }

    // Return recorded terminal status.
    return this.toHoldDetailDto(existing, existing.status, now);
  }

  private findHoldByRequestKey(userId: string, requestKey: string): Promise<HoldForDetail | null> {
    return this.findHoldForDetail({ userId_requestKey: { userId, requestKey } });
  }

  private loadHoldForDetail(holdId: string): Promise<HoldForDetail | null> {
    return this.findHoldForDetail({ id: holdId });
  }

  private findHoldForDetail(where: Prisma.HoldWhereUniqueInput): Promise<HoldForDetail | null> {
    return this.prisma.hold.findUnique({
      where,
      include: {
        event: {
          select: {
            id: true,
            slug: true,
            name: true,
            startsAt: true,
            doorsAt: true,
            timeZone: true,
            currencyCode: true,
            venue: { select: { name: true, city: true } },
          },
        },
        seats: {
          select: {
            eventSeatId: true,
            eventSeat: {
              select: {
                priceTier: { select: { priceMinor: true } },
                seat: {
                  select: {
                    rowLabel: true,
                    seatNumber: true,
                    section: { select: { name: true } },
                  },
                },
              },
            },
          },
        },
        booking: { select: { id: true } },
      },
    });
  }

  /**
   * Calculate the effective status using PostgreSQL and Redis.
   */
  private async computeEffectiveStatus(
    hold: HoldOwnershipCheckRecord,
    now: Date,
  ): Promise<HoldStatusDto> {
    if (hold.status !== HoldStatus.ACTIVE) {
      return hold.status;
    }

    if (hold.expiresAt <= now) {
      return HoldStatus.EXPIRED;
    }

    const seatIds = hold.seats.map((seat) => seat.eventSeatId);

    const ownedCount = await this.seatLocks.countOwnedLocks(hold.eventId, seatIds, hold.id);

    if (ownedCount !== seatIds.length) {
      return HoldStatus.EXPIRED;
    }

    return HoldStatus.ACTIVE;
  }

  private toHoldDetailDto(hold: HoldForDetail, status: HoldStatusDto, now: Date): HoldDetailDto {
    const seats = hold.seats.map((seat) => ({
      eventSeatId: seat.eventSeatId,
      sectionName: seat.eventSeat.seat.section.name,
      rowLabel: seat.eventSeat.seat.rowLabel,
      seatNumber: seat.eventSeat.seat.seatNumber,
      priceMinor: seat.eventSeat.priceTier.priceMinor,
    }));

    const totalMinor = seats.reduce((sum, seat) => sum + seat.priceMinor, 0);

    return {
      id: hold.id,
      eventId: hold.eventId,
      event: {
        slug: hold.event.slug,
        title: hold.event.name,
        startsAt: hold.event.startsAt.toISOString(),
        doorsAt: hold.event.doorsAt?.toISOString(),
        timeZone: hold.event.timeZone,
        venue: {
          name: hold.event.venue.name,
          city: hold.event.venue.city,
        },
      },
      status,
      expiresAt: hold.expiresAt.toISOString(),
      serverNow: now.toISOString(),
      seats,
      totalMinor,
      currencyCode: hold.event.currencyCode,
      ...(hold.booking ? { bookingId: hold.booking.id } : {}),
    };
  }

  private async assertEventHoldable(eventId: string, now: Date): Promise<void> {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      select: {
        id: true,
        status: true,
        salesStartsAt: true,
        salesEndsAt: true,
      },
    });

    if (!event || event.status === EventStatus.DRAFT) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
        detail: "Event does not exist or is not published.",
      });
    }

    if (event.status === EventStatus.CANCELLED) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.EVENT_CANCELLED,
        detail: "Event has been cancelled.",
      });
    }

    if (event.status === EventStatus.POSTPONED) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SALES_POSTPONED,
        detail: "Event has been postponed.",
      });
    }

    if (event.status !== EventStatus.PUBLISHED) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
        detail: "Event does not exist or is not published.",
      });
    }

    if (event.salesStartsAt && now < event.salesStartsAt) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SALES_NOT_STARTED,
        detail: "Ticket sales have not started.",
      });
    }

    if (event.salesEndsAt && now >= event.salesEndsAt) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SALES_ENDED,
        detail: "Ticket sales have ended.",
      });
    }
  }

  /**
   * Transition `PENDING` -> `FAILED`, then clean up any locks owned by the hold.
   *
   * If cleanup fails, locksReleasedAt remains null and the worker retries.
   */
  private async failPendingHoldAndCleanup(hold: HoldForLockCleanup): Promise<void> {
    try {
      const result = await this.prisma.hold.updateMany({
        where: {
          id: hold.id,
          status: HoldStatus.PENDING,
        },
        data: {
          status: HoldStatus.FAILED,
        },
      });

      if (result.count === 1) {
        await this.cleanupHoldLocks(hold);
        return;
      }

      // Another operation may have already resolved the hold.
      await this.cleanupIfTerminal(hold);
    } catch (error) {
      this.logger.error(`Failed to finalize and clean up pending hold ${hold.id}.`, error);
      // Leave the record for the reconciliation worker.
    }
  }

  /**
   * Cleanup only if the hold has already reached a terminal state.
   */
  private async cleanupIfTerminal(hold: HoldForLockCleanup): Promise<void> {
    const current = await this.prisma.hold.findUnique({
      where: { id: hold.id },
      select: { status: true },
    });

    if (!current || !isTerminalHoldStatus(current.status)) {
      return;
    }

    await this.cleanupHoldLocks(hold);
  }

  /**
   * Release Redis locks and persist the cleanup marker.
   *
   * If Redis succeeds but the DB update fails, a retry is safe:
   * releaseOwnedSeats is ownership-checked and idempotent.
   */
  private async cleanupHoldLocks(hold: HoldForLockCleanup, now: Date = new Date()): Promise<void> {
    const seatIds = hold.seats.map((seat) => seat.eventSeatId);

    await this.seatLocks.releaseOwnedSeats(hold.eventId, seatIds, hold.id);

    await this.prisma.hold.updateMany({
      where: {
        id: hold.id,
        status: {
          in: [HoldStatus.RELEASED, HoldStatus.EXPIRED, HoldStatus.FAILED, HoldStatus.CONSUMED],
        },
        locksReleasedAt: null,
      },
      data: {
        locksReleasedAt: now,
      },
    });
  }

  /**
   * Cleanup terminal holds from the release endpoint.
   * Avoid another Redis operation when cleanup is already confirmed.
   */
  private async cleanupTerminalHold(hold: HoldForRelease, now: Date): Promise<void> {
    if (hold.locksReleasedAt) {
      return;
    }

    try {
      await this.cleanupHoldLocks(hold, now);
    } catch (error) {
      this.logger.error(`Failed to clean up terminal hold ${hold.id}.`, error);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Hold was updated, but seat lock cleanup is pending.",
      });
    }
  }

  /**
   * Resolve a concurrent release/checkout/expiration transition.
   */
  private async cleanupIfTerminalForRelease(
    holdId: string,
    userId: string,
    now: Date,
  ): Promise<void> {
    const current = await this.prisma.hold.findUnique({
      where: { id: holdId },
      select: {
        id: true,
        userId: true,
        eventId: true,
        status: true,
        locksReleasedAt: true,
        seats: {
          select: { eventSeatId: true },
        },
      },
    });

    if (!current || current.userId !== userId) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
        detail: "Hold was not found.",
      });
    }

    if (current.status === HoldStatus.RELEASED || current.status === HoldStatus.EXPIRED) {
      await this.cleanupTerminalHold(
        {
          ...current,
          expiresAt: now,
        },
        now,
      );

      return;
    }

    throw new ProblemException({
      status: 409,
      code: INTERNAL_ERROR_CODE.HOLD_NOT_RELEASABLE,
      detail: "Hold cannot be released in its current state.",
    });
  }
}
