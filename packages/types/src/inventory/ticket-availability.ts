import { createConstEnum } from "../utils/constant-value";
import type { ConstMap, ConstValue, ConstEnumSchema } from "../utils/constant-value";

export const TICKET_AVAILABILITY = {
  not_available: "not_available",
  available: "available",
  low: "low",
  temporarily_unavailable: "temporarily_unavailable",
  sold_out: "sold_out",
} as const;

export type TicketAvailabilityMap = ConstMap<typeof TICKET_AVAILABILITY>;
export type TicketAvailabilityDto = ConstValue<typeof TICKET_AVAILABILITY>;

export const ticketAvailabilitySchema: ConstEnumSchema<TicketAvailabilityMap> = createConstEnum(
  TICKET_AVAILABILITY,
).describe("Inventory state of tickets");
