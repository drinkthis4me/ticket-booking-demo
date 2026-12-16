import { z } from "zod";
import { holdIdSchema } from "./hold-id";
import { idSchema } from "../primitives/id";
import { isoDatetimeSchema, timeZoneSchema } from "../utils";
import { holdStatusSchema, type HoldStatusDto } from "./hold-status";

// --- Event summary ---

export interface HoldDetailEventVenueDto {
  name: string;
  city: string;
}

export type HoldDetailEventVenueShape = {
  name: z.ZodString;
  city: z.ZodString;
};

export const holdDetailEventVenueSchema: z.ZodObject<HoldDetailEventVenueShape> = z.object({
  name: z.string().min(1),
  city: z.string().min(1),
});

export interface HoldDetailEventDto {
  slug: string;
  title: string;
  startsAt: string;
  doorsAt?: string;
  timeZone: string;
  venue: HoldDetailEventVenueDto;
}

export type HoldDetailEventShape = {
  slug: z.ZodString;
  title: z.ZodString;
  startsAt: z.ZodISODateTime;
  doorsAt: z.ZodOptional<z.ZodISODateTime>;
  timeZone: typeof timeZoneSchema;
  venue: typeof holdDetailEventVenueSchema;
};

export const holdDetailEventSchema: z.ZodObject<HoldDetailEventShape> = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  startsAt: isoDatetimeSchema,
  doorsAt: isoDatetimeSchema.optional(),
  timeZone: timeZoneSchema,
  venue: holdDetailEventVenueSchema,
});

// --- Seat ---

export interface HoldDetailSeatDto {
  eventSeatId: string;
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
  priceMinor: number;
}

export type HoldDetailSeatShape = {
  eventSeatId: typeof idSchema;
  sectionName: z.ZodString;
  rowLabel: z.ZodString;
  seatNumber: z.ZodInt;
  priceMinor: z.ZodInt;
};

export const holdDetailSeatSchema: z.ZodObject<HoldDetailSeatShape> = z.object({
  eventSeatId: idSchema,
  sectionName: z.string().min(1),
  rowLabel: z.string().min(1),
  seatNumber: z.int().positive(),
  priceMinor: z.int().min(0),
});

// --- Response ---

export interface HoldDetailDto {
  id: string;
  eventId: string;
  event: HoldDetailEventDto;
  status: HoldStatusDto;
  expiresAt: string;
  serverNow: string;
  seats: HoldDetailSeatDto[];
  totalMinor: number;
  currencyCode: string;
  bookingId?: string;
}

export type HoldDetailShape = {
  id: typeof holdIdSchema;
  eventId: typeof idSchema;
  event: typeof holdDetailEventSchema;
  status: typeof holdStatusSchema;
  expiresAt: typeof isoDatetimeSchema;
  serverNow: typeof isoDatetimeSchema;
  seats: z.ZodArray<typeof holdDetailSeatSchema>;
  totalMinor: z.ZodInt;
  currencyCode: z.ZodString;
  bookingId: z.ZodOptional<typeof idSchema>;
};

export const holdDetailSchema: z.ZodObject<HoldDetailShape> = z.object({
  id: holdIdSchema,
  eventId: idSchema,
  event: holdDetailEventSchema,
  status: holdStatusSchema,
  expiresAt: isoDatetimeSchema,
  serverNow: isoDatetimeSchema,
  seats: z.array(holdDetailSeatSchema),
  totalMinor: z.int().min(0),
  currencyCode: z.string().length(3),
  bookingId: idSchema.optional(),
});
