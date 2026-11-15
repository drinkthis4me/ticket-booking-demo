import { z } from "zod";

export const bookingStatusSchema: z.ZodEnum<{
  pending: "pending";
  confirmed: "confirmed";
  cancelled: "cancelled";
}> = z.enum(["pending", "confirmed", "cancelled"]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const bookingSummarySchema: z.ZodObject<{
  id: z.ZodString;
  eventName: z.ZodString;
  seats: z.ZodNumber;
}> = z.object({
  id: z.string().min(1),
  eventName: z.string().min(1),
  seats: z.number().int().positive(),
});
export type BookingSummary = z.infer<typeof bookingSummarySchema>;
