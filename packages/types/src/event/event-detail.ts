import { z } from "zod";
import { categorySchema } from "./category";
import { isoDatetimeSchema, timeZoneSchema } from "../utils/date";
import { ticketAvailabilitySchema } from "./ticket-availability";
import { eventLifecycleSchema } from "./event-lifecycle";
import { eventSectionSchema } from "./event-section";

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
  slug: z.ZodString;
  name: z.ZodString;
  address: z.ZodString;
  city: z.ZodString;
  region: z.ZodOptional<z.ZodString>;
  postalCode: z.ZodOptional<z.ZodString>;
  mapUrl: z.ZodOptional<z.ZodString>;
  transitNote: z.ZodOptional<z.ZodString>;
  accessibilityContact: z.ZodOptional<z.ZodString>;
  capacity: z.ZodOptional<z.ZodNumber>;
}> = z.object({
  id: z.uuidv4(),
  slug: z.string(),
  name: z.string(),
  address: z.string(),
  city: z.string(),
  region: z.string().optional(),
  postalCode: z.string().optional(),
  mapUrl: z.string().optional(),
  transitNote: z.string().optional(),
  accessibilityContact: z.string().optional(),
  capacity: z.number().int().nonnegative().optional(),
});

const eventDetailImagesSchema: z.ZodObject<{
  cover: typeof eventImageSchema;
  gallery: z.ZodOptional<z.ZodArray<typeof eventImageSchema>>;
}> = z.object({
  cover: eventImageSchema,
  gallery: z.array(eventImageSchema).optional(),
});

const eventTicketingSchema: z.ZodObject<{
  availability: typeof ticketAvailabilitySchema;
  onSaleAt: z.ZodOptional<z.ZodISODateTime>;
  salesEndAt: z.ZodOptional<z.ZodISODateTime>;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodString;
  minTicketsPerOrder: z.ZodNumber;
  maxTicketsPerOrder: z.ZodNumber;
  waitlistEnabled: z.ZodBoolean;
  reminderEnabled: z.ZodBoolean;
}> = z.object({
  availability: ticketAvailabilitySchema,
  onSaleAt: isoDatetimeSchema.optional(),
  salesEndAt: isoDatetimeSchema.optional(),

  startingPriceMinor: z.number().optional(),
  currencyCode: z.string(),

  minTicketsPerOrder: z.number(),
  maxTicketsPerOrder: z.number(),
  waitlistEnabled: z.boolean(),
  reminderEnabled: z.boolean(),
});

export const eventIdSchema: z.ZodUUID = z.uuidv4();
export type EventId = z.infer<typeof eventIdSchema>;

export const eventDetailSchema: z.ZodObject<{
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  subtitle: z.ZodOptional<z.ZodString>;
  description: z.ZodString;
  category: typeof categorySchema;
  eventLifecycle: typeof eventLifecycleSchema;
  startsAt: z.ZodISODateTime;
  endsAt: z.ZodOptional<z.ZodISODateTime>;
  doorsAt: z.ZodOptional<z.ZodISODateTime>;
  minimumAge: z.ZodOptional<z.ZodNumber>;
  statusNotice: z.ZodOptional<z.ZodString>;
  timeZone: z.ZodString;
  venue: typeof eventDetailVenueSchema;
  images: typeof eventDetailImagesSchema;
  ticketing: typeof eventTicketingSchema;
  sections: z.ZodArray<typeof eventSectionSchema>;
}> = z.object({
  id: eventIdSchema,
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  description: z.string(),
  category: categorySchema,
  eventLifecycle: eventLifecycleSchema,
  startsAt: isoDatetimeSchema,
  endsAt: isoDatetimeSchema.optional(),
  doorsAt: isoDatetimeSchema.optional(),
  minimumAge: z.number().int().positive().optional(),
  statusNotice: z.string().optional(),
  timeZone: timeZoneSchema,

  venue: eventDetailVenueSchema,

  images: eventDetailImagesSchema,

  ticketing: eventTicketingSchema,
  sections: z.array(eventSectionSchema),
});
export type EventDetailDto = z.infer<typeof eventDetailSchema>;
