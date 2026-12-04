import { EventSeatStatus, type EventStatus } from "@/generated/prisma/enums";

/**
 * One query shape shared by every home-catalog read. Only the cheapest
 * available seat and the number of available seats are loaded: the mapper
 * needs a starting price and a sold-out signal, not the full inventory.
 */
export const eventSummarySelect = {
  id: true,
  slug: true,
  name: true,
  status: true,
  currencyCode: true,
  coverImageUrl: true,
  coverImageAlt: true,
  timeZone: true,
  startsAt: true,
  publishedAt: true,
  endsAt: true,
  salesStartsAt: true,
  salesEndsAt: true,
  category: { select: { slug: true, name: true } },
  venue: { select: { name: true, city: true } },
  eventSeats: {
    where: { status: EventSeatStatus.AVAILABLE },
    orderBy: { priceTier: { priceMinor: "asc" } },
    take: 1,
    select: { priceTier: { select: { priceMinor: true } } },
  },
  _count: {
    select: {
      eventSeats: { where: { status: EventSeatStatus.AVAILABLE } },
    },
  },
} as const;

/** Shape returned by every homepage query, kept separate from the public DTO. */
export type EventSummarySource = {
  id: string;
  slug: string;
  name: string;
  status: EventStatus;
  currencyCode: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  timeZone: string;
  startsAt: Date;
  publishedAt: Date | null;
  endsAt: Date | null;
  salesStartsAt: Date | null;
  salesEndsAt: Date | null;
  category: { slug: string; name: string };
  venue: { name: string; city: string };
  eventSeats: Array<{ priceTier: { priceMinor: number } }>;
  _count: { eventSeats: number };
};
