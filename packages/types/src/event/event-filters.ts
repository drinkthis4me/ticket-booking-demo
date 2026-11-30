import { z } from "zod";

export const cityFilterOptionSchema: z.ZodObject<{
  value: z.ZodString;
  label: z.ZodString;
}> = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});
export type CityFilterOption = z.infer<typeof cityFilterOptionSchema>;

export const eventFiltersSchema: z.ZodObject<{
  cities: z.ZodArray<typeof cityFilterOptionSchema>;
}> = z.object({
  cities: z.array(cityFilterOptionSchema),
});
export type EventFiltersDto = z.infer<typeof eventFiltersSchema>;
