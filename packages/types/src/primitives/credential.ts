import { z } from "zod";

export const emailSchema: z.ZodType<string> = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254))
  .describe("Email with max length of 254. Normalized before validating.");

export const passwordSchema: z.ZodString = z.string().min(8).max(128);
