import { z } from "zod";
import { holdIdSchema } from "./hold-id";

export interface CreateHoldRequestDto {
  eventSeatIds: string[];
  requestKey: string;
}

export const createHoldRequestSchema: z.ZodType<CreateHoldRequestDto> = z.object({
  eventSeatIds: z
    .array(holdIdSchema)
    .min(1, "At least one seat is required.")
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Seat IDs must be unique.",
    }),
  requestKey: z.string().trim().min(1).max(100),
});
