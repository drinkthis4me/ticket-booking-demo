import { Injectable } from "@nestjs/common";
import { INTERNAL_ERROR_CODE, type SeatAvailability, type SeatMapDto } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { PrismaService } from "@/core/prisma/prisma.service";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { SeatHoldsService } from "../seat-holds/seat-holds.service";

@Injectable()
export class SeatMapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly seatHolds: SeatHoldsService,
  ) {}

  // GET /events/:id/seat-map
  async getSeatMap(id: string, now: Date = new Date()): Promise<SeatMapDto> {
    const event = await this.prisma.event.findUnique({
      where: { id },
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

    if (!event) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
        detail: "Event does not exist or is not published.",
      });
    }

    this.assertEventReadable(event, now);
    this.assertMapConfigured(event.venue.mapWidth, event.venue.mapHeight);

    const sections = await this.prisma.section.findMany({
      where: { venueId: event.venue.id },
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

    if (sections.every((s) => s.seats.length === 0)) {
      throw new ProblemException({
        status: 500,
        code: INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
        detail: "Seat map is not configured for this event.",
      });
    }

    const eventSeats = await this.prisma.eventSeat.findMany({
      where: { eventId: event.id },
      select: {
        id: true,
        seatId: true,
        status: true,
        priceTierId: true,
      },
    });

    const eventSeatBySeatId = new Map(eventSeats.map((es) => [es.seatId, es]));
    const heldSeatIds = await this.seatHolds.getHeldSeatIds(
      event.id,
      eventSeats.filter((es) => es.status === EventSeatStatus.AVAILABLE).map((es) => es.id),
    );
    const priceTierById = new Map(event.eventPriceTiers.map((tier) => [tier.id, tier]));

    return {
      eventId: event.id,
      event: {
        id: event.id,
        slug: event.slug,
        title: event.name,
        startsAt: event.startsAt.toISOString(),
        doorsAt: event.doorsAt?.toISOString(),
        timeZone: event.timeZone,
        venue: {
          id: event.venue.id,
          name: event.venue.name,
          city: event.venue.city,
        },
      },
      venue: {
        id: event.venue.id,
        name: event.venue.name,
        map: {
          width: event.venue.mapWidth!,
          height: event.venue.mapHeight!,
        },
        mapElements: event.venue.mapElements
          .map((element) => {
            const rect =
              element.x != null &&
              element.y != null &&
              element.width != null &&
              element.height != null
                ? { x: element.x, y: element.y, width: element.width, height: element.height }
                : undefined;
            const mapPath = element.mapPath ?? undefined;
            if (!mapPath && !rect) return null;
            return {
              id: element.id,
              type: element.type,
              name: element.name ?? undefined,
              sortOrder: element.sortOrder,
              mapPath,
              rect,
            };
          })
          .filter((element): element is NonNullable<typeof element> => element !== null),
      },
      priceTiers: event.eventPriceTiers.map((tier) => ({
        id: tier.id,
        name: tier.name,
        description: tier.description ?? undefined,
        priceMinor: tier.priceMinor,
        currencyCode: event.currencyCode,
        sortOrder: tier.sortOrder,
      })),
      sections: sections.map((section) => {
        const seats = section.seats.map((seat) => {
          const eventSeat = eventSeatBySeatId.get(seat.id);
          const availability = this.resolveAvailability(eventSeat, heldSeatIds);
          return {
            seatId: seat.id,
            eventSeatId: eventSeat?.id,
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            x: seat.positionX ?? 0,
            y: seat.positionY ?? 0,
            seatType: seat.seatType,
            priceTierId: eventSeat?.priceTierId,
            availability,
          };
        });

        const availableCount = seats.filter((s) => s.availability === "available").length;
        const sectionPrices = section.seats
          .map((seat) => {
            const tierId = eventSeatBySeatId.get(seat.id)?.priceTierId;
            if (!tierId) return undefined;
            return priceTierById.get(tierId)?.priceMinor;
          })
          .filter((price): price is number => typeof price === "number");
        const priceTierIds = [
          ...new Set(seats.map((seat) => seat.priceTierId).filter((id): id is string => !!id)),
        ];

        return {
          id: section.id,
          name: section.name,
          sortOrder: section.sortOrder,
          mapPath: section.mapPath ?? undefined,
          labelPosition:
            section.labelX != null && section.labelY != null
              ? { x: section.labelX, y: section.labelY }
              : undefined,
          availableCount,
          totalSeatCount: seats.length,
          minPriceMinor: sectionPrices.length > 0 ? Math.min(...sectionPrices) : undefined,
          maxPriceMinor: sectionPrices.length > 0 ? Math.max(...sectionPrices) : undefined,
          priceTierIds,
          seats,
        };
      }),
      asOf: now.toISOString(),
    };
  }

  private assertEventReadable(
    event: { status: EventStatus; salesStartsAt: Date | null; salesEndsAt: Date | null },
    now: Date,
  ): void {
    if (event.status === EventStatus.DRAFT) {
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

    if (event.salesEndsAt && now > event.salesEndsAt) {
      throw new ProblemException({
        status: 409,
        code: INTERNAL_ERROR_CODE.SALES_ENDED,
        detail: "Ticket sales have ended.",
      });
    }
  }

  private assertMapConfigured(mapWidth: number | null, mapHeight: number | null): void {
    if (mapWidth == null || mapHeight == null) {
      throw new ProblemException({
        status: 500,
        code: INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED,
        detail: "Seat map is not configured for this event.",
      });
    }
  }

  private resolveAvailability(
    eventSeat: { status: EventSeatStatus; id: string } | undefined,
    heldSeatIds: ReadonlySet<string>,
  ): SeatAvailability {
    if (!eventSeat) return "not_for_sale";
    if (eventSeat.status === EventSeatStatus.SOLD) return "sold";
    if (heldSeatIds.has(eventSeat.id)) return "held";
    return "available";
  }
}
