import { z } from "zod";

const EVENT_SALES_STATUS = {
  upcoming: "upcoming",
  on_sale: "on_sale",
  sold_out: "sold_out",
  ended: "ended",
  cancelled: "cancelled",
} as const;
export type EventSalesStatus = (typeof EVENT_SALES_STATUS)[keyof typeof EVENT_SALES_STATUS];
export const eventSalesStatusSchema: z.ZodEnum<{
  upcoming: "upcoming";
  on_sale: "on_sale";
  sold_out: "sold_out";
  ended: "ended";
  cancelled: "cancelled";
}> = z.enum(Object.values(EVENT_SALES_STATUS));
