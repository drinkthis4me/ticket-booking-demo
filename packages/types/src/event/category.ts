import { z } from "zod";
import { isoDatetimeSchema, timeZoneSchema } from "../utils/date";
import { eventSalesStatusSchema } from "./event-sales-status";

const CATEGORY_SLUG = {
  concerts: "concerts",
  comedy: "comedy",
  theater: "theater",
  sports: "sports",
  festivals: "festivals",
} as const;
export type CategorySlug = (typeof CATEGORY_SLUG)[keyof typeof CATEGORY_SLUG];
export const categorySlugSchema: z.ZodEnum<Record<CategorySlug, CategorySlug>> = z.enum(
  Object.values(CATEGORY_SLUG),
);

export const categorySchema: z.ZodObject<{
  slug: typeof categorySlugSchema;
  name: z.ZodString;
  eventCount: z.ZodNumber;
}> = z.object({
  slug: categorySlugSchema,
  name: z.string(),
  eventCount: z.number(),
});
export type CategoryDto = z.infer<typeof categorySchema>;

const eventSummaryVenueSchema: z.ZodObject<{
  name: z.ZodString;
  city: z.ZodString;
}> = z.object({
  name: z.string(),
  city: z.string(),
});

const eventSummaryImageSchema: z.ZodObject<{
  src: z.ZodString;
  alt: z.ZodString;
}> = z.object({
  src: z.string(),
  alt: z.string(),
});

export const eventSummarySchema: z.ZodObject<{
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  category: z.ZodEnum<Record<CategorySlug, CategorySlug>>;
  salesStatus: typeof eventSalesStatusSchema;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodString;
  startsAt: z.ZodISODateTime;
  timeZone: z.ZodString;
  onSaleAt: z.ZodOptional<z.ZodISODateTime>;
  venue: z.ZodObject<{
    name: z.ZodString;
    city: z.ZodString;
  }>;
  image: z.ZodObject<{
    src: z.ZodString;
    alt: z.ZodString;
  }>;
}> = z.object({
  id: z.uuidv4(),
  slug: z.string(),
  title: z.string(),
  category: categorySlugSchema,
  salesStatus: eventSalesStatusSchema,
  startingPriceMinor: z.number().optional(),
  currencyCode: z.string(),
  startsAt: isoDatetimeSchema,
  timeZone: timeZoneSchema,
  onSaleAt: isoDatetimeSchema.optional(),

  venue: eventSummaryVenueSchema,

  image: eventSummaryImageSchema,
});
export type EventSummaryDto = z.infer<typeof eventSummarySchema>;

export const eventCatalogSchema: z.ZodObject<{
  categories: z.ZodArray<typeof categorySchema>;
  featuredEvent: z.ZodNullable<typeof eventSummarySchema>;
  events: z.ZodArray<typeof eventSummarySchema>;
  announcements: z.ZodArray<typeof eventSummarySchema>;
}> = z.object({
  categories: z.array(categorySchema),
  featuredEvent: eventSummarySchema.nullable(),
  events: z.array(eventSummarySchema),
  announcements: z
    .array(eventSummarySchema)
    .describe("Recently announced or published events, not recently created database records."),
});
export type eventCatalogDto = z.infer<typeof eventCatalogSchema>;
