import type {
  CategorySlug,
  EventDetailDto,
  EventSalesStatus,
  EventSummaryDto,
} from "@ticket-booking/types";
import { EventStatus } from "@/generated/prisma/enums";
import type { EventDetailSource } from "../events/event-detail.source";
import type { EventSummarySource } from "../events/event-summary.source";

const MIN_TICKETS_PER_ORDER = 1;
const MAX_TICKETS_PER_ORDER = 8;

export function deriveSalesStatus(event: EventSummarySource, now: Date): EventSalesStatus {
  if (event.status === EventStatus.CANCELLED) {
    return "cancelled";
  }

  if (event.endsAt && event.endsAt <= now) {
    return "ended";
  }

  if (event.salesEndsAt && event.salesEndsAt <= now) {
    return "sold_out";
  }

  if (event.salesStartsAt && event.salesStartsAt > now) {
    return "upcoming";
  }

  if (event._count.eventSeats === 0) {
    return "sold_out";
  }

  return "on_sale";
}

/** Maps an internal event record to the shared front-page contract. */
export function toEventSummary(event: EventSummarySource, now: Date = new Date()): EventSummaryDto {
  return {
    id: event.id,
    slug: event.slug,
    title: event.name,
    category: event.category.slug as CategorySlug,
    salesStatus: deriveSalesStatus(event, now),
    startingPriceMinor: event.eventSeats[0]?.priceMinor,
    currencyCode: event.currencyCode,
    startsAt: event.startsAt.toISOString(),
    timeZone: event.timeZone,
    onSaleAt: event.salesStartsAt?.toISOString(),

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
      salesStatus: deriveSalesStatus(event, now),
      onSaleAt: event.salesStartsAt?.toISOString(),
      salesEndAt: event.salesEndsAt?.toISOString(),
      startingPriceMinor: event.eventSeats[0]?.priceMinor,
      currencyCode: event.currencyCode,
      minTicketsPerOrder: MIN_TICKETS_PER_ORDER,
      maxTicketsPerOrder: MAX_TICKETS_PER_ORDER,
    },
  };
}
