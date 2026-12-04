import type {
  CategorySlug,
  EventDetailDto,
  EventLifecycleDto,
  EventSummaryDto,
} from "@ticket-booking/types";
import { EVENT_LIFECYCLE } from "@ticket-booking/types";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "./event-detail.source";
import type { EventSummarySource } from "./event-summary.source";

const MIN_TICKETS_PER_ORDER = 1;
const MAX_TICKETS_PER_ORDER = 8;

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
      // TODO: Discounted ticket feature
      isDiscounted: false,
      onSaleAt: event.salesStartsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceTier.priceMinor,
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
  const eventLifecycle = deriveEventLifecycle(event, now);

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
    eventLifecycle,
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
      onSaleAt: event.salesStartsAt?.toISOString(),
      salesEndAt: event.salesEndsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceTier.priceMinor,
      currencyCode: event.currencyCode,
      minTicketsPerOrder: MIN_TICKETS_PER_ORDER,
      maxTicketsPerOrder: MAX_TICKETS_PER_ORDER,
    },
  };
}
