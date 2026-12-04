import { z } from "zod";

export const isoDatetimeSchema: z.ZodISODateTime = z.iso
  .datetime({ offset: true })
  .describe("ISO 8601 timestamp with offset or UTC indicator");

export const timeZoneSchema: z.ZodString = z.string().describe("IANA time zone");
