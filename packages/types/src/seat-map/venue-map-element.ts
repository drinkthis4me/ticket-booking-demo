import { z } from "zod";
import { createConstEnum } from "../utils/constant-value";
import type { ConstMap, ConstValue, ConstEnumSchema } from "../utils/constant-value";

// --- Element Type ---

export const VENUE_MAP_ELEMENT_TYPE = {
  stage: "STAGE",
  pitch: "PITCH",
  court: "COURT",
  aisle: "AISLE",
  entrance: "ENTRANCE",
  other: "OTHER",
} as const;

export type VenueMapElementTypeMap = ConstMap<typeof VENUE_MAP_ELEMENT_TYPE>;
export type VenueMapElementType = ConstValue<typeof VENUE_MAP_ELEMENT_TYPE>;

export const venueMapElementTypeSchema: ConstEnumSchema<VenueMapElementTypeMap> =
  createConstEnum(VENUE_MAP_ELEMENT_TYPE);

// --- Element Rect ---

export interface VenueMapElementRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type VenueMpaElementRectShape = {
  x: z.ZodNumber;
  y: z.ZodNumber;
  width: z.ZodNumber;
  height: z.ZodNumber;
};

export const venueMapElementRectSchema: z.ZodObject<VenueMpaElementRectShape> = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});

// --- Venue Map Element ---

export interface VenueMapElementDto {
  id: string;
  type: VenueMapElementType;
  name?: string;
  sortOrder: number;
  mapPath?: string;
  rect?: VenueMapElementRect;
}

export const venueMapElementSchema: z.ZodType<VenueMapElementDto> = z
  .object({
    id: z.uuidv4(),
    type: venueMapElementTypeSchema,
    name: z.string().optional(),
    sortOrder: z.int(),
    mapPath: z.string().optional(),
    rect: venueMapElementRectSchema.optional(),
  })
  .refine((value) => !!value.mapPath || !!value.rect, {
    message: "Venue map element must have mapPath or rect",
  });
