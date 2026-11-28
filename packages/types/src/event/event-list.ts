import { z } from "zod";
import { categorySlugSchema, type CategorySlug } from "./category";
import { eventSummarySchema } from "./event-summary";
import { isoDatetimeSchema } from "../utils/date";
import { paginationMetaSchema, paginationQuerySchema } from "../utils/pagination";
import { preprocessEmptyValue } from "../utils/preprocess-empty-value";

export const EVENT_LIST_SORT = {
  title: "title",
  price: "price",
  upcoming: "upcoming",
  recentlyAnnounced: "recently_announced",
} as const;
export type EventListSort = (typeof EVENT_LIST_SORT)[keyof typeof EVENT_LIST_SORT];
export const EVENT_LIST_SORT_MAX_KEYS = 3;
export const DEFAULT_EVENT_LIST_SORT: `-${EventListSort}` = `-${EVENT_LIST_SORT.recentlyAnnounced}`;

export type EventSortDirection = "asc" | "desc";
export type EventSort = { field: EventListSort; direction: EventSortDirection };

const SORT_KEYS = Object.values(EVENT_LIST_SORT);
const SORT_TOKEN = String.raw`\s*[+-]?(?:${SORT_KEYS.join("|")})\s*`;
const SORT_PATTERN = new RegExp(
  `^${SORT_TOKEN}(?:,${SORT_TOKEN}){0,${EVENT_LIST_SORT_MAX_KEYS - 1}}$`,
);

/** The query value stays a string so it can be forwarded verbatim as a URL param. */
export function parseEventSort(sort: string): EventSort[] {
  return sort.split(",").map((token) => {
    const trimmed = token.trim();
    const prefix = trimmed[0];
    const direction: EventSortDirection = prefix === "-" ? "desc" : "asc";
    const key = prefix === "-" || prefix === "+" ? trimmed.slice(1) : trimmed;

    return { field: key as EventListSort, direction };
  });
}

function hasDuplicateSortKeys(sort: string): boolean {
  const keys = sort.split(",").map((token) => token.trim().replace(/^[+-]/, "").trim());
  return new Set(keys).size !== keys.length;
}

const eventSortQuerySchema = z.preprocess(
  preprocessEmptyValue,
  z
    .string()
    .regex(SORT_PATTERN)
    .refine((value) => !hasDuplicateSortKeys(value), {
      message: "sort keys must be unique",
    })
    .default(DEFAULT_EVENT_LIST_SORT)
    .describe(
      `Comma-separated sort keys (${SORT_KEYS.join(", ")}); prefix - for descending, + or no prefix for ascending; at most ${EVENT_LIST_SORT_MAX_KEYS} keys`,
    ),
);

const eventStartsAfterQuerySchema = z.preprocess(
  preprocessEmptyValue,
  isoDatetimeSchema.optional(),
);
const eventStartsBeforeQuerySchema = z.preprocess(
  preprocessEmptyValue,
  isoDatetimeSchema.optional(),
);

type EventListQuery = {
  category?: CategorySlug;
  city?: string;
  search?: string;
  sort: string;
  starts_after?: string;
  starts_before?: string;
  page: number;
  pageSize: number;
};

export const eventListQuerySchema: z.ZodType<EventListQuery, unknown> = z
  .object({
    category: categorySlugSchema.optional(),
    city: z.string().optional(),
    search: z.string().trim().optional(),

    sort: eventSortQuerySchema,
    starts_after: eventStartsAfterQuerySchema,
    starts_before: eventStartsBeforeQuerySchema,
    ...paginationQuerySchema.shape,
  })
  .superRefine((query, ctx) => {
    if (
      query.starts_after &&
      query.starts_before &&
      Date.parse(query.starts_after) >= Date.parse(query.starts_before)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["starts_before"],
        message: "starts_before must be later than starts_after",
      });
    }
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
