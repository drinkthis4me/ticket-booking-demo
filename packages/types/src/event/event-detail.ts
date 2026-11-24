import { z } from "zod";
import { categorySchema } from "./category";
import { isoDatetimeSchema, timeZoneSchema } from "../utils/date";
import { eventSalesStatusSchema } from "./event-sales-status";

export const eventImageSchema: z.ZodObject<{
  src: z.ZodString;
  alt: z.ZodString;
}> = z.object({
  src: z.string(),
  alt: z.string(),
});
export type EventImage = z.infer<typeof eventImageSchema>;

const eventDetailVenueSchema: z.ZodObject<{
  id: z.ZodUUID;
  name: z.ZodString;
  address: z.ZodString;
  city: z.ZodString;
}> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  address: z.string(),
  city: z.string(),
});

const eventDetailImagesSchema: z.ZodObject<{
  cover: typeof eventImageSchema;
  gallery: z.ZodOptional<z.ZodArray<typeof eventImageSchema>>;
}> = z.object({
  cover: eventImageSchema,
  gallery: z.array(eventImageSchema).optional(),
});

const eventTicketingSchema: z.ZodObject<{
  salesStatus: typeof eventSalesStatusSchema;
  onSaleAt: z.ZodOptional<z.ZodISODateTime>;
  salesEndAt: z.ZodOptional<z.ZodISODateTime>;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodString;
  minTicketsPerOrder: z.ZodNumber;
  maxTicketsPerOrder: z.ZodNumber;
}> = z.object({
  salesStatus: eventSalesStatusSchema,
  onSaleAt: isoDatetimeSchema.optional(),
  salesEndAt: isoDatetimeSchema.optional(),

  startingPriceMinor: z.number().optional(),
  currencyCode: z.string(),

  minTicketsPerOrder: z.number(),
  maxTicketsPerOrder: z.number(),
});

export const eventDetailSchema: z.ZodObject<{
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  subtitle: z.ZodOptional<z.ZodString>;
  description: z.ZodString;
  category: typeof categorySchema;
  startsAt: z.ZodISODateTime;
  endsAt: z.ZodOptional<z.ZodISODateTime>;
  timeZone: z.ZodString;
  venue: z.ZodObject<{
    id: z.ZodUUID;
    name: z.ZodString;
    address: z.ZodString;
    city: z.ZodString;
  }>;
  images: z.ZodObject<{
    cover: typeof eventImageSchema;
    gallery: z.ZodOptional<z.ZodArray<typeof eventImageSchema>>;
  }>;
  ticketing: z.ZodObject<{
    salesStatus: typeof eventSalesStatusSchema;
    onSaleAt: z.ZodOptional<z.ZodISODateTime>;
    salesEndAt: z.ZodOptional<z.ZodISODateTime>;
    startingPriceMinor: z.ZodOptional<z.ZodNumber>;
    currencyCode: z.ZodString;
    minTicketsPerOrder: z.ZodNumber;
    maxTicketsPerOrder: z.ZodNumber;
  }>;
}> = z.object({
  id: z.uuidv4(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  description: z.string(),
  category: categorySchema,
  startsAt: isoDatetimeSchema,
  endsAt: isoDatetimeSchema.optional(),
  timeZone: timeZoneSchema,

  venue: eventDetailVenueSchema,

  images: eventDetailImagesSchema,

  ticketing: eventTicketingSchema,
});
export type EventDetailDto = z.infer<typeof eventDetailSchema>;
