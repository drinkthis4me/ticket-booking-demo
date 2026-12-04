import { z } from "zod";

export interface CityFilterOption {
  value: string;
  label: string;
}

type CityFilterOptionShape = {
  value: z.ZodString;
  label: z.ZodString;
};

export const cityFilterOptionSchema: z.ZodObject<CityFilterOptionShape> = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
});

export interface EventFiltersDto {
  cities: CityFilterOption[];
}

type EventFiltersShape = {
  cities: z.ZodArray<typeof cityFilterOptionSchema>;
};

export const eventFiltersSchema: z.ZodObject<EventFiltersShape> = z.object({
  cities: z.array(cityFilterOptionSchema),
});
