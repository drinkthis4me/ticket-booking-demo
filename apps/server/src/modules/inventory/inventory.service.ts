import { Injectable } from "@nestjs/common";
import {
  EXACT_SECTION_REMAINING_COUNT_LIMIT,
  INTERNAL_ERROR_CODE,
  LOW_INVENTORY_THRESHOLD,
  TICKET_AVAILABILITY,
  type EventInventoryDto,
  type SectionInventoryDto,
  type TicketAvailabilityDto,
} from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { PrismaService } from "@/core/prisma/prisma.service";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { SeatHoldsService } from "../seat-holds/seat-holds.service";

type InventoryEvent = {
  id: string;
  status: EventStatus;
  currencyCode: string;
  salesStartsAt: Date | null;
  salesEndsAt: Date | null;
  endsAt: Date | null;
  venueId: string;
};

type InventorySection = {
  id: string;
  name: string;
  sortOrder: number;
};

type InventorySeat = {
  id: string;
  status: EventSeatStatus;
  priceMinor: number;
  sectionId: string;
};

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly seatHolds: SeatHoldsService,
  ) {}

  async getEventInventory(id: string, now: Date = new Date()): Promise<EventInventoryDto> {
    const event = await this.prisma.event.findUnique({
      where: { id },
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

    if (!event || event.status === EventStatus.DRAFT) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
        detail: "Event does not exist or is not published.",
      });
    }

    const sections = await this.prisma.section.findMany({
      where: { venueId: event.venueId },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { id: true, name: true, sortOrder: true },
    });

    const eventSeats = await this.prisma.eventSeat.findMany({
      where: { eventId: event.id },
      select: {
        id: true,
        status: true,
        priceTier: { select: { priceMinor: true } },
        seat: { select: { sectionId: true } },
      },
    });

    const seats: InventorySeat[] = eventSeats.map((seat) => ({
      id: seat.id,
      status: seat.status,
      priceMinor: seat.priceTier.priceMinor,
      sectionId: seat.seat.sectionId,
    }));

    const sectionInventory = this.shouldReturnUnavailable(event, now)
      ? this.buildUnavailableSections(sections, seats)
      : await this.buildAvailableSections(event.id, sections, seats);

    return {
      eventId: event.id,
      currencyCode: event.currencyCode,
      sections: sectionInventory,
      asOf: now.toISOString(),
    };
  }

  private shouldReturnUnavailable(event: InventoryEvent, now: Date): boolean {
    if (event.status === EventStatus.CANCELLED || event.status === EventStatus.POSTPONED) {
      return true;
    }

    if (event.status !== EventStatus.PUBLISHED) {
      return true;
    }

    if (event.salesStartsAt && now < event.salesStartsAt) {
      return true;
    }

    if (event.salesEndsAt && now > event.salesEndsAt) {
      return true;
    }

    if (event.endsAt && event.endsAt <= now) {
      return true;
    }

    return false;
  }

  private buildUnavailableSections(
    sections: InventorySection[],
    seats: InventorySeat[],
  ): SectionInventoryDto[] {
    const seatsBySectionId = this.groupSeatsBySection(seats);

    return sections.map((section) => {
      const sectionSeats = seatsBySectionId.get(section.id) ?? [];
      return {
        id: section.id,
        name: section.name,
        capacity: sectionSeats.length,
        availability: TICKET_AVAILABILITY.not_available,
      };
    });
  }

  private async buildAvailableSections(
    eventId: string,
    sections: InventorySection[],
    seats: InventorySeat[],
  ): Promise<SectionInventoryDto[]> {
    const seatsBySectionId = this.groupSeatsBySection(seats);
    const availableSeatIds = seats
      .filter((seat) => seat.status === EventSeatStatus.AVAILABLE)
      .map((seat) => seat.id);
    const heldSeatIds = await this.seatHolds.getHeldSeatIds(eventId, availableSeatIds);

    return sections.map((section) => {
      const sectionSeats = seatsBySectionId.get(section.id) ?? [];
      const totalSeats = sectionSeats.length;
      const soldSeats = sectionSeats.filter((seat) => seat.status === EventSeatStatus.SOLD).length;
      const availableSeats = sectionSeats.filter(
        (seat) => seat.status === EventSeatStatus.AVAILABLE && !heldSeatIds.has(seat.id),
      );
      const activeHeldSeats = sectionSeats.filter(
        (seat) => seat.status === EventSeatStatus.AVAILABLE && heldSeatIds.has(seat.id),
      ).length;
      const availableCount = totalSeats - soldSeats - activeHeldSeats;
      const priceMinor =
        availableSeats.length > 0
          ? Math.min(...availableSeats.map((seat) => seat.priceMinor))
          : sectionSeats.length > 0
            ? Math.min(...sectionSeats.map((seat) => seat.priceMinor))
            : undefined;

      return {
        id: section.id,
        name: section.name,
        priceMinor,
        capacity: totalSeats,
        availability: this.deriveAvailability(totalSeats, availableCount, activeHeldSeats),
        remainingCount:
          availableCount <= EXACT_SECTION_REMAINING_COUNT_LIMIT ? availableCount : undefined,
      };
    });
  }

  private groupSeatsBySection(seats: InventorySeat[]): Map<string, InventorySeat[]> {
    const grouped = new Map<string, InventorySeat[]>();
    for (const seat of seats) {
      const sectionSeats = grouped.get(seat.sectionId);
      if (sectionSeats) {
        sectionSeats.push(seat);
      } else {
        grouped.set(seat.sectionId, [seat]);
      }
    }
    return grouped;
  }

  private deriveAvailability(
    capacity: number,
    availableCount: number,
    activeHeldSeats: number,
  ): TicketAvailabilityDto {
    if (capacity === 0 || (availableCount === 0 && activeHeldSeats === 0)) {
      return TICKET_AVAILABILITY.sold_out;
    }

    if (availableCount === 0 && activeHeldSeats > 0) {
      return TICKET_AVAILABILITY.temporarily_unavailable;
    }

    if (availableCount <= LOW_INVENTORY_THRESHOLD) {
      return TICKET_AVAILABILITY.low;
    }

    return TICKET_AVAILABILITY.available;
  }
}
