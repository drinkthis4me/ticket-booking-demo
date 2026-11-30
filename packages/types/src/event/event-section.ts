import { z } from "zod";
import { ticketAvailabilitySchema } from "./ticket-availability";

export const eventSectionSchema: z.ZodObject<{
  id: z.ZodUUID;
  name: z.ZodString;
  priceMinor: z.ZodOptional<z.ZodNumber>;
  capacity: z.ZodNumber;
  availability: typeof ticketAvailabilitySchema;
  remainingCount: z.ZodOptional<z.ZodNumber>;
}> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  priceMinor: z.number().int().nonnegative().optional(),
  capacity: z.number().int().nonnegative(),
  availability: ticketAvailabilitySchema,
  remainingCount: z.number().int().nonnegative().optional(),
});
export type EventSectionDto = z.infer<typeof eventSectionSchema>;
