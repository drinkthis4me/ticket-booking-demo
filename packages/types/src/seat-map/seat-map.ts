import { z } from "zod";
import { eventIdSchema } from "../event";
import { isoDatetimeSchema, timeZoneSchema } from "../primitives/date";
import { priceTierSchema } from "../event/price-tier";
import { venueMapElementSchema, type VenueMapElementDto } from "./venue-map-element";
import { seatAvailabilitySchema } from "./seat-availability";
import { ConstValue } from "../utils/constant-value";

// --- Shared Nested Types & Shapes ---

export interface VenueMapDimensionsDto {
  width: number;
  height: number;
}

export type VenueMapDimensionsShape = {
  width: z.ZodNumber;
  height: z.ZodNumber;
};

export const venueMapDimensionsSchema: z.ZodObject<VenueMapDimensionsShape> = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
});

export interface MapPositionDto {
  x: number;
  y: number;
}

export type MapPositionShape = {
  x: z.ZodNumber;
  y: z.ZodNumber;
};

export const mapPositionSchema: z.ZodObject<MapPositionShape> = z.object({
  x: z.number(),
  y: z.number(),
});

// --- Venue ---

export interface SeatMapVenueDto {
  id: string;
  name: string;
  map: VenueMapDimensionsDto;
  mapElements: VenueMapElementDto[];
}

export type SeatMapVenueShape = {
  id: z.ZodUUID;
  name: z.ZodString;
  map: typeof venueMapDimensionsSchema;
  mapElements: z.ZodArray<typeof venueMapElementSchema>;
};

export const seatMapVenueSchema: z.ZodObject<SeatMapVenueShape> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  map: venueMapDimensionsSchema,
  mapElements: z.array(venueMapElementSchema),
});

// --- Seat ---

export const SEAT_TYPE = {
  STANDARD: "STANDARD",
  VIP: "VIP",
  ACCESSIBLE: "ACCESSIBLE",
} as const;

export type SeatType = ConstValue<typeof SEAT_TYPE>;

export interface SeatDto {
  seatId: string;
  eventSeatId?: string;
  rowLabel: string;
  seatNumber: number;
  seatType: SeatType;
  x: number;
  y: number;
  priceTierId?: string;
  availability: z.infer<typeof seatAvailabilitySchema>;
}

export type SeatShape = {
  seatId: z.ZodUUID;
  eventSeatId: z.ZodOptional<z.ZodUUID>;
  rowLabel: z.ZodString;
  seatNumber: z.ZodInt;
  seatType: z.ZodEnum<typeof SEAT_TYPE>;
  x: z.ZodNumber;
  y: z.ZodNumber;
  priceTierId: z.ZodOptional<z.ZodUUID>;
  availability: typeof seatAvailabilitySchema;
};

export const seatSchema: z.ZodObject<SeatShape> = z.object({
  seatId: z.uuidv4(),
  eventSeatId: z.uuidv4().optional(),
  rowLabel: z.string(),
  seatNumber: z.int().positive(),
  seatType: z.enum(SEAT_TYPE),
  x: z.number(),
  y: z.number(),
  priceTierId: z.uuidv4().optional(),
  availability: seatAvailabilitySchema,
});

// --- Section ---

export interface SeatMapSectionDto {
  id: string;
  name: string;
  sortOrder: number;
  mapPath?: string;
  labelPosition?: MapPositionDto;
  availableCount: number;
  totalSeatCount: number;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  priceTierIds: string[];
  seats: SeatDto[];
}

export type SeatMapSectionShape = {
  id: z.ZodUUID;
  name: z.ZodString;
  sortOrder: z.ZodInt;
  mapPath: z.ZodOptional<z.ZodString>;
  labelPosition: z.ZodOptional<typeof mapPositionSchema>;
  availableCount: z.ZodInt;
  totalSeatCount: z.ZodInt;
  minPriceMinor: z.ZodOptional<z.ZodInt>;
  maxPriceMinor: z.ZodOptional<z.ZodInt>;
  priceTierIds: z.ZodArray<z.ZodUUID>;
  seats: z.ZodArray<typeof seatSchema>;
};

export const seatMapSectionSchema: z.ZodObject<SeatMapSectionShape> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  sortOrder: z.int(),
  mapPath: z.string().optional().describe("Section boundary for frontend."),
  labelPosition: mapPositionSchema.optional().describe("Position for frontend to draw the label"),
  availableCount: z.int().nonnegative(),
  totalSeatCount: z.int().nonnegative(),
  minPriceMinor: z.int().nonnegative().optional(),
  maxPriceMinor: z.int().nonnegative().optional(),
  priceTierIds: z.array(z.uuidv4()),
  seats: z.array(seatSchema),
});

// --- Event Summary ---

export interface SeatMapEventVenueDto {
  id: string;
  name: string;
  city: string;
}

export type SeatMapEventVenueShape = {
  id: z.ZodUUID;
  name: z.ZodString;
  city: z.ZodString;
};

export const seatMapEventVenueSchema: z.ZodObject<SeatMapEventVenueShape> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  city: z.string(),
});

export interface SeatMapEventDto {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  doorsAt?: string;
  timeZone: string;
  venue: SeatMapEventVenueDto;
}

export type SeatMapEventShape = {
  id: z.ZodUUID;
  slug: z.ZodString;
  title: z.ZodString;
  startsAt: z.ZodISODateTime;
  doorsAt: z.ZodOptional<z.ZodISODateTime>;
  timeZone: typeof timeZoneSchema;
  venue: typeof seatMapEventVenueSchema;
};

export const seatMapEventSchema: z.ZodObject<SeatMapEventShape> = z.object({
  id: z.uuidv4(),
  slug: z.string(),
  title: z.string(),
  startsAt: isoDatetimeSchema,
  doorsAt: isoDatetimeSchema.optional(),
  timeZone: timeZoneSchema,
  venue: seatMapEventVenueSchema,
});

// --- Seat Map ---

export interface SeatMapDto {
  eventId: string;
  event: SeatMapEventDto;
  venue: SeatMapVenueDto;
  priceTiers: z.infer<typeof priceTierSchema>[];
  sections: SeatMapSectionDto[];
  asOf: string;
}

export type SeatMapShape = {
  eventId: typeof eventIdSchema;
  event: typeof seatMapEventSchema;
  venue: typeof seatMapVenueSchema;
  priceTiers: z.ZodArray<typeof priceTierSchema>;
  sections: z.ZodArray<typeof seatMapSectionSchema>;
  asOf: typeof isoDatetimeSchema;
};

export const seatMapSchema: z.ZodObject<SeatMapShape> = z.object({
  eventId: eventIdSchema,
  event: seatMapEventSchema,
  venue: seatMapVenueSchema,
  priceTiers: z.array(priceTierSchema),
  sections: z.array(seatMapSectionSchema),
  asOf: isoDatetimeSchema.describe("Timestamp when the seat map snapshot was generated."),
});
