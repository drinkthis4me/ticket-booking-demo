import type { Prisma } from "@/generated/prisma/client";
import { EventStatus } from "@/generated/prisma/enums";
import { eventSummarySelect } from "./event-summary.source";

/** Full public event detail, including the fields needed for the category count. */
export const eventDetailSelect = {
  ...eventSummarySelect,
  subtitle: true,
  description: true,
  category: {
    select: {
      slug: true,
      name: true,
      _count: { select: { events: { where: { status: EventStatus.PUBLISHED } } } },
    },
  },
  venue: { select: { id: true, name: true, address: true, city: true } },
} as const;

export type EventDetailSource = Prisma.EventGetPayload<{ select: typeof eventDetailSelect }>;
