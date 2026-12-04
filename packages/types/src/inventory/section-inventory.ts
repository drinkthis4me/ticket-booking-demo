import { z } from "zod";
import { ticketAvailabilitySchema, type TicketAvailabilityDto } from "./ticket-availability";
import { idSchema } from "../primitives/id";

export interface SectionInventoryDto {
  id: string;
  name: string;
  priceMinor?: number;
  capacity: number;
  availability: TicketAvailabilityDto;
  remainingCount?: number;
}

export type SectionInventoryShape = {
  id: typeof idSchema;
  name: z.ZodString;
  priceMinor: z.ZodOptional<z.ZodInt>;
  capacity: z.ZodInt;
  availability: typeof ticketAvailabilitySchema;
  remainingCount: z.ZodOptional<z.ZodInt>;
};

export const sectionInventorySchema: z.ZodObject<SectionInventoryShape> = z.object({
  id: idSchema,
  name: z.string(),
  priceMinor: z.int().nonnegative().optional(),
  capacity: z.int().nonnegative(),
  availability: ticketAvailabilitySchema,
  remainingCount: z.int().nonnegative().optional(),
});
