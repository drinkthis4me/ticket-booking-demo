import type {
  CategorySlug,
  EventDetailDto,
  EventLifecycleDto,
  EventSummaryDto,
  TicketAvailabilityDto,
} from "@ticket-booking/types";
import { EVENT_LIFECYCLE, TICKET_AVAILABILITY } from "@ticket-booking/types";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";

const MIN_TICKETS_PER_ORDER = 1;
const MAX_TICKETS_PER_ORDER = 8;
const LOW_INVENTORY_THRESHOLD = 10;

export function deriveEventLifecycle(event: EventSummarySource, now: Date): EventLifecycleDto {
  if (event.status === EventStatus.CANCELLED) {
    return EVENT_LIFECYCLE.cancelled;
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

/** Maps an internal event record to the shared detail-page contract. */
export function toEventDetail(event: EventDetailSource, now: Date = new Date()): EventDetailDto {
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
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt?.toISOString(),
    timeZone: event.timeZone,

    venue: {
      id: event.venue.id,
      name: event.venue.name,
      address: event.venue.address,
      city: event.venue.city,
    },

    images: {
      cover: {
        src: event.coverImageUrl ?? "",
        alt: event.coverImageAlt ?? event.name,
      },
    },

    ticketing: {
      availability: deriveTicketAvailability(event, now),
      onSaleAt: event.salesStartsAt?.toISOString(),
      salesEndAt: event.salesEndsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceMinor,
      currencyCode: event.currencyCode,
      minTicketsPerOrder: MIN_TICKETS_PER_ORDER,
      maxTicketsPerOrder: MAX_TICKETS_PER_ORDER,
    },
  };
}
