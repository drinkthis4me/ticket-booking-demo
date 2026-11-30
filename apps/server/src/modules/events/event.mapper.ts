import type {
  CategorySlug,
  EventDetailDto,
  EventLifecycleDto,
  EventSectionDto,
  EventSummaryDto,
  TicketAvailabilityDto,
} from "@ticket-booking/types";
import { EVENT_LIFECYCLE, TICKET_AVAILABILITY } from "@ticket-booking/types";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";

const MIN_TICKETS_PER_ORDER = 1;
const MAX_TICKETS_PER_ORDER = 8;
const LOW_INVENTORY_THRESHOLD = 10;
/** Sections publish an exact count only when it is small enough to be useful. */
const EXACT_COUNT_LIMIT = 12;

type DetailEventSeat = EventDetailSource["eventSeats"][number];

function isHeld(seat: DetailEventSeat, now: Date): boolean {
  return seat.holdSeats.some((holdSeat) => holdSeat.hold.expiresAt > now);
}

export function deriveEventLifecycle(event: EventSummarySource, now: Date): EventLifecycleDto {
  if (event.status === EventStatus.CANCELLED) {
    return EVENT_LIFECYCLE.cancelled;
  }

  if (event.status === EventStatus.POSTPONED) {
    return EVENT_LIFECYCLE.postponed;
  }

  if (event.endsAt && event.endsAt <= now) {
    return EVENT_LIFECYCLE.ended;
  }

  if (event.startsAt <= now) {
    return EVENT_LIFECYCLE.ongoing;
  }

  return EVENT_LIFECYCLE.upcoming;
}

export function deriveTicketAvailability(
  event: EventSummarySource,
  now: Date,
): TicketAvailabilityDto {
  if (
    event.status === EventStatus.CANCELLED ||
    event.status === EventStatus.POSTPONED ||
    (event.salesStartsAt && event.salesStartsAt > now) ||
    (event.salesEndsAt && event.salesEndsAt <= now) ||
    (event.endsAt && event.endsAt <= now)
  ) {
    return TICKET_AVAILABILITY.not_available;
  }

  if (event._count.eventSeats === 0) {
    // TODO: More accurate count (totalSeats > 0 && soldSeats >= totalSeats)
    return TICKET_AVAILABILITY.sold_out;
  }

  // TODO: Edge case: availableSeats == 0 AND heldSeats > 0 -> "temporarily_unavailable"

  // TODO: More accurate count (availableSeats = totalSeats - soldSeats - heldSeats)
  if (event._count.eventSeats <= LOW_INVENTORY_THRESHOLD) {
    return TICKET_AVAILABILITY.low;
  }

  return TICKET_AVAILABILITY.available;
}

/** Maps an internal event record to the shared front-page contract. */
export function toEventSummary(event: EventSummarySource, now: Date = new Date()): EventSummaryDto {
  return {
    id: event.id,
    slug: event.slug,
    title: event.name,
    category: event.category.slug as CategorySlug,
    startsAt: event.startsAt.toISOString(),
    publishedAt: event.publishedAt?.toISOString(),
    timeZone: event.timeZone,
    eventLifecycle: deriveEventLifecycle(event, now),

    ticketing: {
      availability: deriveTicketAvailability(event, now),
      // TODO: Discounted ticket feature
      isDiscounted: false,
      onSaleAt: event.salesStartsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceMinor,
      currencyCode: event.currencyCode,
    },

    venue: {
      name: event.venue.name,
      city: event.venue.city,
    },

    image: {
      src: event.coverImageUrl ?? "",
      alt: event.coverImageAlt ?? event.name,
    },
  };
}

function deriveSectionAvailability(
  capacity: number,
  remaining: number,
  held: number,
): TicketAvailabilityDto {
  if (remaining === 0) {
    return held > 0 ? TICKET_AVAILABILITY.temporarily_unavailable : TICKET_AVAILABILITY.sold_out;
  }

  if (remaining * 10 <= capacity) {
    return TICKET_AVAILABILITY.low;
  }

  return TICKET_AVAILABILITY.available;
}

function buildSections(event: EventDetailSource, now: Date): EventSectionDto[] {
  const grouped = new Map<string, { id: string; name: string; seats: DetailEventSeat[] }>();

  for (const seat of event.eventSeats) {
    const section = seat.seat.section;
    const group = grouped.get(section.id) ?? { id: section.id, name: section.name, seats: [] };
    group.seats.push(seat);
    grouped.set(section.id, group);
  }

  return [...grouped.values()]
    .sort((left, right) => left.name.localeCompare(right.name))
    .map(({ id, name, seats }) => {
      const held = seats.filter((seat) => isHeld(seat, now)).length;
      const sold = seats.filter((seat) => seat.status === EventSeatStatus.SOLD).length;
      const capacity = seats.length;
      const remaining = Math.max(0, capacity - sold - held);
      const prices = seats
        .filter((seat) => seat.status === EventSeatStatus.AVAILABLE && !isHeld(seat, now))
        .map((seat) => seat.priceMinor);

      return {
        id,
        name,
        priceMinor: prices.length > 0 ? Math.min(...prices) : undefined,
        capacity,
        availability: deriveSectionAvailability(capacity, remaining, held),
        remainingCount: remaining <= EXACT_COUNT_LIMIT ? remaining : undefined,
      };
    });
}

function deriveDetailAvailability(
  event: EventDetailSource,
  now: Date,
  capacity: number,
  remaining: number,
  held: number,
): TicketAvailabilityDto {
  if (
    event.status === EventStatus.CANCELLED ||
    event.status === EventStatus.POSTPONED ||
    (event.salesStartsAt && event.salesStartsAt > now) ||
    (event.salesEndsAt && event.salesEndsAt <= now) ||
    (event.endsAt && event.endsAt <= now)
  ) {
    return TICKET_AVAILABILITY.not_available;
  }

  if (capacity === 0) {
    return TICKET_AVAILABILITY.sold_out;
  }

  return deriveSectionAvailability(capacity, remaining, held);
}

/** Maps an internal event record to the shared detail-page contract. */
export function toEventDetail(event: EventDetailSource, now: Date = new Date()): EventDetailDto {
  const sections = buildSections(event, now);
  const capacity = event.eventSeats.length;
  const held = event.eventSeats.filter((seat) => isHeld(seat, now)).length;
  const sold = event.eventSeats.filter((seat) => seat.status === EventSeatStatus.SOLD).length;
  const remaining = Math.max(0, capacity - sold - held);
  const availability = deriveDetailAvailability(event, now, capacity, remaining, held);
  const prices = event.eventSeats
    .filter((seat) => seat.status === EventSeatStatus.AVAILABLE && !isHeld(seat, now))
    .map((seat) => seat.priceMinor);

  return {
    id: event.id,
    slug: event.slug,
    title: event.name,
    subtitle: event.subtitle ?? undefined,
    description: event.description ?? "",
    category: {
      slug: event.category.slug as CategorySlug,
      name: event.category.name,
      eventCount: event.category._count.events,
    },
    eventLifecycle: deriveEventLifecycle(event, now),
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt?.toISOString(),
    doorsAt: event.doorsAt?.toISOString(),
    minimumAge: event.minimumAge ?? undefined,
    statusNotice: event.statusNotice ?? undefined,
    timeZone: event.timeZone,

    venue: {
      id: event.venue.id,
      slug: event.venue.slug,
      name: event.venue.name,
      address: event.venue.address,
      city: event.venue.city,
      region: event.venue.region ?? undefined,
      postalCode: event.venue.postalCode ?? undefined,
      mapUrl: event.venue.mapUrl ?? undefined,
      transitNote: event.venue.transitNote ?? undefined,
      accessibilityContact: event.venue.accessibilityContact ?? undefined,
      capacity: event.venue.capacity ?? undefined,
    },

    images: {
      cover: {
        src: event.coverImageUrl ?? "",
        alt: event.coverImageAlt ?? event.name,
      },
    },

    ticketing: {
      availability,
      onSaleAt: event.salesStartsAt?.toISOString(),
      salesEndAt: event.salesEndsAt?.toISOString(),
      startingPriceMinor: prices.length > 0 ? Math.min(...prices) : undefined,
      currencyCode: event.currencyCode,
      minTicketsPerOrder: MIN_TICKETS_PER_ORDER,
      maxTicketsPerOrder: MAX_TICKETS_PER_ORDER,
      waitlistEnabled: availability === TICKET_AVAILABILITY.sold_out,
      reminderEnabled:
        deriveEventLifecycle(event, now) === EVENT_LIFECYCLE.upcoming &&
        Boolean(event.salesStartsAt && event.salesStartsAt > now),
    },
    sections,
  };
}
