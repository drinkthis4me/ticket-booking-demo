import { z } from "zod";
import { isoDatetimeSchema, timeZoneSchema } from "../utils/date";
import { categorySlugSchema } from "./category";
import { ticketAvailabilitySchema } from "./ticket-availability";
import { eventLifecycleSchema } from "./event-lifecycle";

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

const eventSummaryTicketingSchema: z.ZodObject<{
  availability: typeof ticketAvailabilitySchema;
  isDiscounted: z.ZodBoolean;
  onSaleAt: z.ZodOptional<typeof isoDatetimeSchema>;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodString;
}> = z.object({
  availability: ticketAvailabilitySchema,
  isDiscounted: z.boolean(),
  onSaleAt: isoDatetimeSchema.optional(),
  startingPriceMinor: z.number().optional(),
  currencyCode: z.string(),
});

export const eventSummarySchema: z.ZodObject<{
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  category: typeof categorySlugSchema;
  startsAt: z.ZodISODateTime;
  publishedAt: z.ZodOptional<typeof isoDatetimeSchema>;
  timeZone: z.ZodString;
  eventLifecycle: typeof eventLifecycleSchema;
  ticketing: typeof eventSummaryTicketingSchema;
  venue: typeof eventSummaryVenueSchema;
  image: typeof eventSummaryImageSchema;
}> = z.object({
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
  image: eventSummaryImageSchema,
});
export type EventSummaryDto = z.infer<typeof eventSummarySchema>;
