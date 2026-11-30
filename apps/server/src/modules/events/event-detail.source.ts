import type { Prisma } from "@/generated/prisma/client";
import { EventStatus, HoldStatus } from "@/generated/prisma/enums";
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
  // Overrides the summary's cheapest-available-seat select: section pricing and
  // counts need every seat, plus active holds so held inventory is not double sold.
  eventSeats: {
    select: {
      id: true,
      priceMinor: true,
      status: true,
      seat: {
        select: {
          id: true,
          section: { select: { id: true, name: true } },
        },
      },
      holdSeats: {
        where: { hold: { status: HoldStatus.ACTIVE } },
        select: {
          id: true,
          hold: { select: { expiresAt: true } },
        },
      },
    },
  },
} as const;

export type EventDetailSource = Prisma.EventGetPayload<{ select: typeof eventDetailSelect }>;
