import type { Prisma } from "@/generated/prisma/client";
import { EventSeatStatus, EventStatus } from "@/generated/prisma/enums";
import { eventSummarySelect } from "./event-summary.source";

/** Full public event detail, including the fields needed for the category count. */
export const eventDetailSelect = {
  ...eventSummarySelect,
  subtitle: true,
  description: true,
  doorsAt: true,
  minimumAge: true,
  statusNotice: true,
  category: {
    select: {
      slug: true,
      name: true,
      _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
    },
  },
  venue: {
    select: {
      id: true,
      slug: true,
      name: true,
      address: true,
      city: true,
      region: true,
      postalCode: true,
      mapUrl: true,
      transitNote: true,
      accessibilityContact: true,
      capacity: true,
    },
  },
  // Detail only needs the cheapest currently unsold seat for starting price.
  // Section-level inventory is served by GET /events/:id/inventory.
  eventSeats: {
    where: { status: EventSeatStatus.AVAILABLE },
    orderBy: { priceTier: { priceMinor: "asc" } },
    take: 1,
    select: { priceTier: { select: { priceMinor: true } } },
  },
} as const;

export type EventDetailSource = Prisma.EventGetPayload<{ select: typeof eventDetailSelect }>;
