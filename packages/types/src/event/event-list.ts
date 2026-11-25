import { z } from "zod";
import { categorySlugSchema } from "./category";
import { eventSummarySchema } from "./event-summary";
import {
  pageQuerySchema,
  pageSizeQuerySchema,
  paginationMetaSchema,
  paginationQuerySchema,
} from "../utils/pagination";

export const EVENT_LIST_SORT_BY = {
  date: "date",
  price: "price",
  recent: "recent",
} as const;
export type EventListSortBy = (typeof EVENT_LIST_SORT_BY)[keyof typeof EVENT_LIST_SORT_BY];
export const eventListSortBySchema: z.ZodDefault<
  z.ZodEnum<Record<EventListSortBy, EventListSortBy>>
> = z.enum(Object.values(EVENT_LIST_SORT_BY)).default(EVENT_LIST_SORT_BY.recent);

export const eventListQuerySchema: z.ZodObject<{
  category: z.ZodOptional<typeof categorySlugSchema>;
  city: z.ZodOptional<z.ZodString>;
  search: z.ZodOptional<z.ZodString>;
  sortBy: typeof eventListSortBySchema;
  page: typeof pageQuerySchema;
  pageSize: typeof pageSizeQuerySchema;
}> = z.object({
  category: categorySlugSchema.optional(),
  city: z.string().optional(),
  search: z.string().trim().optional(),

  sortBy: eventListSortBySchema,
  ...paginationQuerySchema.shape,
});
export type EventListQueryDto = z.infer<typeof eventListQuerySchema>;

export const eventListResponseSchema: z.ZodObject<{
  events: z.ZodArray<typeof eventSummarySchema>;
  pagination: typeof paginationMetaSchema;
}> = z.object({
  events: z.array(eventSummarySchema),
  pagination: paginationMetaSchema,
});
export type EventListResponse = z.infer<typeof eventListResponseSchema>;
