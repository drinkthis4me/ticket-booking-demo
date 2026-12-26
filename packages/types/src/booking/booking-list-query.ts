import { z } from "zod";

export interface BookingListQueryDto {
  page: number;
  pageSize: number;
}

export const bookingListQuerySchema: z.ZodType<BookingListQueryDto> = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});
