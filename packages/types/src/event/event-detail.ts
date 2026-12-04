import { z } from "zod";
import { categorySchema, type CategoryDto } from "./category";
import { isoDatetimeSchema, timeZoneSchema } from "../primitives/date";
import { Image, imageSchema } from "../primitives/image";
import { eventLifecycleSchema, type EventLifecycleDto } from "./event-lifecycle";
import { idSchema } from "../primitives/id";

// --- Venue ---

export interface EventDetailVenueDto {
  id: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  region?: string;
  postalCode?: string;
  mapUrl?: string;
  transitNote?: string;
  accessibilityContact?: string;
  capacity?: number;
}

export type EventDetailVenueShape = {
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
};

export const eventDetailVenueSchema: z.ZodObject<EventDetailVenueShape> = z.object({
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

// --- Images Block ---

export interface EventDetailImagesDto {
  cover: Image;
  gallery?: Image[];
}

export type EventDetailImagesShape = {
  cover: typeof imageSchema;
  gallery: z.ZodOptional<z.ZodArray<typeof imageSchema>>;
};

export const eventDetailImagesSchema: z.ZodObject<EventDetailImagesShape> = z.object({
  cover: imageSchema,
  gallery: z.array(imageSchema).optional(),
});

// --- Ticketing Block ---

export interface EventTicketingDto {
  onSaleAt?: string;
  salesEndAt?: string;
  startingPriceMinor?: number;
  currencyCode: string;
  minTicketsPerOrder: number;
  maxTicketsPerOrder: number;
}

export type EventTicketingShape = {
  onSaleAt: z.ZodOptional<z.ZodISODateTime>;
  salesEndAt: z.ZodOptional<z.ZodISODateTime>;
  startingPriceMinor: z.ZodOptional<z.ZodNumber>;
  currencyCode: z.ZodCustomStringFormat<"currency_code">;
  minTicketsPerOrder: z.ZodNumber;
  maxTicketsPerOrder: z.ZodNumber;
};

const eventTicketingSchema: z.ZodObject<EventTicketingShape> = z.object({
  onSaleAt: isoDatetimeSchema.optional(),
  salesEndAt: isoDatetimeSchema.optional(),
  startingPriceMinor: z.number().optional(),
  currencyCode: z.currencyCode(),
  minTicketsPerOrder: z.number(),
  maxTicketsPerOrder: z.number(),
});

// --- Event Detail ---

export interface EventDetailDto {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  category: CategoryDto;
  eventLifecycle: EventLifecycleDto;
  startsAt: string;
  endsAt?: string;
  doorsAt?: string;
  minimumAge?: number;
  statusNotice?: string;
  timeZone: string;
  venue: EventDetailVenueDto;
  images: EventDetailImagesDto;
  ticketing: EventTicketingDto;
}

export type EventDetailShape = {
  id: typeof idSchema;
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
  timeZone: typeof timeZoneSchema;
  venue: typeof eventDetailVenueSchema;
  images: typeof eventDetailImagesSchema;
  ticketing: typeof eventTicketingSchema;
};

export const eventDetailSchema: z.ZodObject<EventDetailShape> = z.object({
  id: idSchema,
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
});
