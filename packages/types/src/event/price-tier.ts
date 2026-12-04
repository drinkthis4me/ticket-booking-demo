import { z } from "zod";

export interface PriceTierDto {
  id: string;
  name: string;
  description?: string;
  priceMinor: number;
  currencyCode: string;
  sortOrder: number;
}

export type PriceTierShape = {
  id: z.ZodUUID;
  name: z.ZodString;
  description: z.ZodOptional<z.ZodString>;
  priceMinor: z.ZodInt;
  currencyCode: z.ZodCustomStringFormat<"currency_code">;
  sortOrder: z.ZodInt;
};

export const priceTierSchema: z.ZodObject<PriceTierShape> = z.object({
  id: z.uuidv4(),
  name: z.string(),
  description: z.string().optional(),
  priceMinor: z.int().nonnegative(),
  currencyCode: z.currencyCode(),
  sortOrder: z.int(),
});
