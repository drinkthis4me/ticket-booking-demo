import { z } from "zod";
import { type SectionInventoryDto, sectionInventorySchema } from "./section-inventory";
import { isoDatetimeSchema } from "../utils";
import { idSchema } from "../primitives/id";

export interface EventInventoryDto {
  eventId: string;
  currencyCode: string;
  sections: SectionInventoryDto[];
  asOf: string;
}

export type EventInventoryShape = {
  eventId: typeof idSchema;
  currencyCode: z.ZodCustomStringFormat<"currency_code">;
  sections: z.ZodArray<typeof sectionInventorySchema>;
  asOf: typeof isoDatetimeSchema;
};

export const eventInventorySchema: z.ZodObject<EventInventoryShape> = z.object({
  eventId: idSchema,
  currencyCode: z.currencyCode(),
  sections: z.array(sectionInventorySchema),
  asOf: isoDatetimeSchema,
});
