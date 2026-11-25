import { z } from "zod";
import { categorySchema } from "./category";
import { eventSummarySchema } from "./event-summary";

export const eventCatalogSchema: z.ZodObject<{
  categories: z.ZodArray<typeof categorySchema>;
  featuredEvent: z.ZodNullable<typeof eventSummarySchema>;
  events: z.ZodArray<typeof eventSummarySchema>;
  announcements: z.ZodArray<typeof eventSummarySchema>;
}> = z
  .object({
    categories: z.array(categorySchema),
    featuredEvent: eventSummarySchema.nullable(),
    events: z.array(eventSummarySchema),
    announcements: z
      .array(eventSummarySchema)
      .describe("Recently announced or published events, not recently created database records."),
  })
  .describe("Curated event catalog for homepage.");
export type EventCatalogDto = z.infer<typeof eventCatalogSchema>;
