import { z } from "zod";
import { isoDatetimeSchema, timeZoneSchema } from "../primitives/date";
import { type Image, imageSchema } from "../primitives/image";
import { type CategorySlug, categorySlugSchema } from "./category";
import { type EventLifecycleDto, eventLifecycleSchema } from "./event-lifecycle";

// --- Venue ---

export interface EventSummaryVenueDto {
  name: string;
  city: string;
}

export type EventSummaryVenueShape = {
  name: z.ZodString;
  city: z.ZodString;
};

export const eventSummaryVenueSchema: z.ZodObject<EventSummaryVenueShape> = z.object({
  name: z.string(),
  city: z.string(),
});

// --- Ticketing Block ---

export interface EventSummaryTicketingDto {
  isDiscounted: boolean;
  onSaleAt?: string;
  startingPriceMinor?: number;
  currencyCode: string;
}
export type EventSummaryTicketingShape = {
  isDiscounted: z.ZodBoolean;
  onSaleAt: z.ZodOptional<typeof isoDatetimeSchema>;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodCustomStringFormat<"currency_code">;
};

export const eventSummaryTicketingSchema: z.ZodObject<EventSummaryTicketingShape> = z.object({
  isDiscounted: z.boolean(),
  onSaleAt: isoDatetimeSchema.optional(),
  startingPriceMinor: z.number().optional(),
  currencyCode: z.currencyCode(),
});

// --- Event summary ---

export interface EventSummaryDto {
  id: string;
  slug: string;
  title: string;
  category: CategorySlug;
  startsAt: string;
  publishedAt?: string;
  timeZone: string;
  eventLifecycle: EventLifecycleDto;
  ticketing: EventSummaryTicketingDto;
  venue: EventSummaryVenueDto;
  image: Image;
}

export type EventSummaryShape = {
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  category: typeof categorySlugSchema;
  startsAt: typeof isoDatetimeSchema;
  publishedAt: z.ZodOptional<typeof isoDatetimeSchema>;
  timeZone: typeof timeZoneSchema;
  eventLifecycle: typeof eventLifecycleSchema;
  ticketing: typeof eventSummaryTicketingSchema;
  venue: typeof eventSummaryVenueSchema;
  image: typeof imageSchema;
};

export const eventSummarySchema: z.ZodObject<EventSummaryShape> = z.object({
  id: z.uuidv4(),
  slug: z.string(),
  title: z.string(),
  category: categorySlugSchema,
  startsAt: isoDatetimeSchema,
  publishedAt: isoDatetimeSchema.optional(),
  timeZone: timeZoneSchema,
  eventLifecycle: eventLifecycleSchema,
  ticketing: eventSummaryTicketingSchema,
  venue: eventSummaryVenueSchema,
  image: imageSchema,
});
