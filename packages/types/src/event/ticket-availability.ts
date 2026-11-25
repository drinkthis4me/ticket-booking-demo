import { z } from "zod";

export const TICKET_AVAILABILITY = {
  not_available: "not_available",
  available: "available",
  low: "low",
  temporarily_unavailable: "temporarily_unavailable",
  sold_out: "sold_out",
} as const;

export type TicketAvailabilityDto = (typeof TICKET_AVAILABILITY)[keyof typeof TICKET_AVAILABILITY];

export const ticketAvailabilitySchema: z.ZodEnum<
  Record<TicketAvailabilityDto, TicketAvailabilityDto>
> = z.enum(Object.values(TICKET_AVAILABILITY)).describe("Inventory state of tickets");
