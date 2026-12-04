import { z } from "zod";
import { EventSummaryDto, eventSummarySchema } from "./event-summary";
import { PaginationMetaDto, paginationMetaSchema } from "../utils/pagination";

export interface EventListResponse {
  events: EventSummaryDto[];
  pagination: PaginationMetaDto;
}

export type EventListShape = {
  events: z.ZodArray<typeof eventSummarySchema>;
  pagination: typeof paginationMetaSchema;
};

export const eventListResponseSchema: z.ZodObject<EventListShape> = z.object({
  events: z.array(eventSummarySchema),
  pagination: paginationMetaSchema,
});
