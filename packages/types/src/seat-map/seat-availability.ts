import { createConstEnum } from "../utils/constant-value";
import type { ConstMap, ConstValue, ConstEnumSchema } from "../utils/constant-value";

export const SEAT_AVAILABILITY = {
  available: "available",
  held: "held",
  sold: "sold",
  notForSale: "not_for_sale",
} as const;

export type SeatAvailabilityMap = ConstMap<typeof SEAT_AVAILABILITY>;
export type SeatAvailability = ConstValue<typeof SEAT_AVAILABILITY>;

export const seatAvailabilitySchema: ConstEnumSchema<SeatAvailabilityMap> =
  createConstEnum(SEAT_AVAILABILITY);
