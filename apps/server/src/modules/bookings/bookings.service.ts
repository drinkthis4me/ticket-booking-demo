import { Injectable, Logger } from "@nestjs/common";
import {
  INTERNAL_ERROR_CODE,
  type BookingDetailDto,
  type BookingListDto,
  type BookingListQueryDto,
  type PurchaseResponseDto,
} from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { PrismaService } from "@/core/prisma/prisma.service";
import {
  BookingStatus,
  EventSeatStatus,
  HoldStatus,
  TicketStatus,
  type Prisma,
} from "@/generated/prisma/client";
import { SeatLockService } from "../seat-holds/seat-lock.service";
import { TicketQrService } from "./ticket-qr.service";

type HoldForPurchase = Prisma.HoldGetPayload<{
  include: {
    booking: { select: { id: true; status: true } };
    event: {
      select: {
        id: true;
        currencyCode: true;
      };
    };
    seats: {
      select: {
        eventSeatId: true;
        eventSeat: {
          select: {
            status: true;
            priceTier: { select: { priceMinor: true } };
          };
        };
      };
    };
  };
}> & {
  // selected scalar fields
  id: string;
  userId: string;
  eventId: string;
  status: HoldStatus;
  expiresAt: Date;
};

type BookingForDetail = Prisma.BookingGetPayload<{
  include: {
    hold: {
      select: {
        event: {
          select: {
            id: true;
            slug: true;
            name: true;
            startsAt: true;
            doorsAt: true;
            timeZone: true;
            venue: { select: { name: true; address: true; city: true } };
          };
        };
      };
    };
    seats: {
      select: {
        priceMinor: true;
        eventSeat: {
          select: {
            seat: {
              select: {
                rowLabel: true;
                seatNumber: true;
                section: { select: { name: true } };
              };
            };
          };
        };
        ticket: {
          select: {
            id: true;
            status: true;
            issuedAt: true;
            checkedInAt: true;
          };
        };
      };
    };
  };
}>;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly seatLocks: SeatLockService,
    private readonly ticketQr: TicketQrService,
  ) {}

  async purchaseHold(
    userId: string,
    holdId: string,
    now: Date = new Date(),
  ): Promise<PurchaseResponseDto> {
    const hold = await this.loadHoldForPurchase(holdId);

    if (!hold || hold.userId !== userId) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_FOUND,
        detail: "Hold was not found.",
      });
    }

    if (hold.status === HoldStatus.CONSUMED) {
      if (hold.booking) {
        return { bookingId: hold.booking.id, status: "CONFIRMED" };
      }
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
        detail: "Hold has already been consumed.",
      });
    }

    this.assertHoldPurchasable(hold, now);
    await this.assertLocksOwned(hold);

    let bookingId: string;
    try {
      bookingId = await this.prisma.$transaction(async (tx) => {
        const consumed = await tx.hold.updateMany({
          where: {
            id: hold.id,
            userId,
            status: HoldStatus.ACTIVE,
            expiresAt: { gt: now },
          },
          data: { status: HoldStatus.CONSUMED },
        });

        if (consumed.count !== 1) {
          const existing = await tx.booking.findUnique({
            where: { holdId: hold.id },
            select: { id: true },
          });
          if (existing) return existing.id;

          throw new ProblemException({
            status: 409,
            code: INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
            detail: "Hold cannot be purchased in its current state.",
          });
        }

        const seatIds = hold.seats.map((s) => s.eventSeatId);
        const sold = await tx.eventSeat.updateMany({
          where: {
            id: { in: seatIds },
            eventId: hold.eventId,
            status: EventSeatStatus.AVAILABLE,
          },
          data: {
            status: EventSeatStatus.SOLD,
            soldAt: now,
          },
        });

        if (sold.count !== seatIds.length) {
          throw new ProblemException({
            status: 409,
            code: INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
            detail: "One or more seats are no longer available.",
          });
        }

        const totalMinor = hold.seats.reduce(
          (sum, seat) => sum + seat.eventSeat.priceTier.priceMinor,
          0,
        );

        const booking = await tx.booking.create({
          data: {
            userId,
            holdId: hold.id,
            status: BookingStatus.CONFIRMED,
            totalMinor,
            currencyCode: hold.event.currencyCode,
            seats: {
              create: hold.seats.map((seat) => ({
                eventSeatId: seat.eventSeatId,
                priceMinor: seat.eventSeat.priceTier.priceMinor,
                ticket: {
                  create: {
                    status: TicketStatus.ACTIVE,
                    issuedAt: now,
                  },
                },
              })),
            },
          },
          select: { id: true },
        });

        return booking.id;
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const existing = await this.prisma.booking.findUnique({
          where: { holdId },
          select: { id: true },
        });
        if (existing) {
          return { bookingId: existing.id, status: "CONFIRMED" };
        }
      }
      throw error;
    }

    await this.releaseLocksAfterCommit(
      hold.eventId,
      hold.id,
      hold.seats.map((s) => s.eventSeatId),
      now,
    );

    return { bookingId, status: "CONFIRMED" };
  }

  async listBookings(userId: string, query: BookingListQueryDto): Promise<BookingListDto> {
    const page = query.page;
    const pageSize = query.pageSize;
    const skip = (page - 1) * pageSize;

    const [totalItems, bookings] = await this.prisma.$transaction([
      this.prisma.booking.count({ where: { userId } }),
      this.prisma.booking.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: pageSize,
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
      }),
    ]);

    return {
      items: bookings.map((b) => ({
        id: b.id,
        status: b.status,
        event: {
          title: b.hold.event.name,
          slug: b.hold.event.slug,
          startsAt: b.hold.event.startsAt.toISOString(),
          timeZone: b.hold.event.timeZone,
          venueName: b.hold.event.venue.name,
          city: b.hold.event.venue.city,
        },
        ticketCount: b._count.seats,
        totalMinor: b.totalMinor,
        currencyCode: b.currencyCode,
        createdAt: b.createdAt.toISOString(),
      })),
      pagination: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pageSize),
      },
    };
  }

  async getBookingDetail(userId: string, bookingId: string): Promise<BookingDetailDto> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        hold: {
          select: {
            event: {
              select: {
                id: true,
                slug: true,
                name: true,
                startsAt: true,
                doorsAt: true,
                timeZone: true,
                venue: { select: { name: true, address: true, city: true } },
              },
            },
          },
        },
        seats: {
          select: {
            priceMinor: true,
            eventSeat: {
              select: {
                seat: {
                  select: {
                    rowLabel: true,
                    seatNumber: true,
                    section: { select: { name: true } },
                  },
                },
              },
            },
            ticket: {
              select: {
                id: true,
                status: true,
                issuedAt: true,
                checkedInAt: true,
              },
            },
          },
          orderBy: [
            { eventSeat: { seat: { section: { sortOrder: "asc" } } } },
            { eventSeat: { seat: { rowLabel: "asc" } } },
            { eventSeat: { seat: { seatNumber: "asc" } } },
          ],
        },
      },
    });

    if (!booking || booking.userId !== userId) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.BOOKING_NOT_FOUND,
        detail: "Booking was not found.",
      });
    }

    return this.toBookingDetailDto(booking);
  }

  private toBookingDetailDto(booking: BookingForDetail): BookingDetailDto {
    return {
      id: booking.id,
      status: booking.status,
      createdAt: booking.createdAt.toISOString(),
      event: {
        id: booking.hold.event.id,
        title: booking.hold.event.name,
        slug: booking.hold.event.slug,
        startsAt: booking.hold.event.startsAt.toISOString(),
        doorsAt: booking.hold.event.doorsAt?.toISOString(),
        timeZone: booking.hold.event.timeZone,
        venue: {
          name: booking.hold.event.venue.name,
          address: booking.hold.event.venue.address,
          city: booking.hold.event.venue.city,
        },
      },
      seats: booking.seats.map((seat) => {
        if (!seat.ticket) {
          throw new Error(`Booking seat is missing ticket for booking ${booking.id}`);
        }
        return {
          ticketId: seat.ticket.id,
          sectionName: seat.eventSeat.seat.section.name,
          rowLabel: seat.eventSeat.seat.rowLabel,
          seatNumber: seat.eventSeat.seat.seatNumber,
          priceMinor: seat.priceMinor,
          ticket: {
            status: seat.ticket.status,
            qrPayload: this.ticketQr.sign(seat.ticket.id),
            issuedAt: seat.ticket.issuedAt.toISOString(),
            checkedInAt: seat.ticket.checkedInAt?.toISOString(),
          },
        };
      }),
      totalMinor: booking.totalMinor,
      currencyCode: booking.currencyCode,
    };
  }

  private async loadHoldForPurchase(holdId: string): Promise<HoldForPurchase | null> {
    return this.prisma.hold.findUnique({
      where: { id: holdId },
      select: {
        id: true,
        userId: true,
        eventId: true,
        status: true,
        expiresAt: true,
        booking: { select: { id: true, status: true } },
        event: { select: { id: true, currencyCode: true } },
        seats: {
          select: {
            eventSeatId: true,
            eventSeat: {
              select: {
                status: true,
                priceTier: { select: { priceMinor: true } },
              },
            },
          },
        },
      },
    }) as Promise<HoldForPurchase | null>;
  }

  private assertHoldPurchasable(hold: HoldForPurchase, now: Date): void {
    if (hold.status !== HoldStatus.ACTIVE || hold.expiresAt <= now) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
        detail:
          hold.expiresAt <= now
            ? "Hold has expired."
            : "Hold cannot be purchased in its current state.",
      });
    }

    if (hold.seats.length === 0) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.HOLD_NOT_PURCHASABLE,
        detail: "Hold has no seats to purchase.",
      });
    }
  }

  private async assertLocksOwned(hold: HoldForPurchase): Promise<void> {
    const seatIds = hold.seats.map((s) => s.eventSeatId);
    const ownedCount = await this.seatLocks.countOwnedLocks(hold.eventId, seatIds, hold.id);

    if (ownedCount !== seatIds.length) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SEAT_NOT_AVAILABLE,
        detail: "One or more seats are no longer held for this reservation.",
      });
    }
  }

  private async releaseLocksAfterCommit(
    eventId: string,
    holdId: string,
    seatIds: string[],
    now: Date,
  ): Promise<void> {
    try {
      await this.seatLocks.releaseOwnedSeats(eventId, seatIds, holdId);
      await this.prisma.hold.updateMany({
        where: {
          id: holdId,
          status: HoldStatus.CONSUMED,
          locksReleasedAt: null,
        },
        data: { locksReleasedAt: now },
      });
    } catch (error) {
      this.logger.error(`Failed to release locks after purchase for hold ${holdId}.`, error);
      // Purchase is already committed; cleanup worker/retry path can reconcile locksReleasedAt.
    }
  }
}
