import { ConstMap, ConstValue, ConstEnumSchema, createConstEnum } from "../utils/constant-value";

export const TICKET_STATUS = {
  ACTIVE: "ACTIVE",
  USED: "USED",
  VOID: "VOID",
} as const;

export type TicketStatusMap = ConstMap<typeof TICKET_STATUS>;
export type TicketStatusDto = ConstValue<typeof TICKET_STATUS>;
export const ticketStatusSchema: ConstEnumSchema<TicketStatusMap> = createConstEnum(TICKET_STATUS);
