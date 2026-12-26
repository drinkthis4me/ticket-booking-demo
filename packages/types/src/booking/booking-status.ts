import { ConstEnumSchema, ConstMap, ConstValue, createConstEnum } from "../utils/constant-value";

export const BOOKING_STATUS = {
  CONFIRMED: "CONFIRMED",
  CANCELLED: "CANCELLED",
} as const;

export type BookingStatusMap = ConstMap<typeof BOOKING_STATUS>;
export type BookingStatusDto = ConstValue<typeof BOOKING_STATUS>;
export const bookingStatusSchema: ConstEnumSchema<BookingStatusMap> =
  createConstEnum(BOOKING_STATUS);
