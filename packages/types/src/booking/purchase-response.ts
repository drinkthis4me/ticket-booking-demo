import { z } from "zod";
import { idSchema } from "../primitives/id";
import { type BookingStatusDto, bookingStatusSchema } from "./booking-status";

export interface PurchaseResponseDto {
  bookingId: string;
  status: BookingStatusDto;
}

export const purchaseResponseSchema: z.ZodType<PurchaseResponseDto> = z.object({
  bookingId: idSchema,
  status: bookingStatusSchema,
});
