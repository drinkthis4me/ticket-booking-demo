import { z } from "zod";
import { createConstEnum } from "../utils/constant-value";
import type { ConstEnumSchema, ConstMap, ConstValue } from "../utils/constant-value";

export const CATEGORY_SLUG = {
  concerts: "concerts",
  comedy: "comedy",
  theater: "theater",
  sports: "sports",
  festivals: "festivals",
} as const;

export type CategorySlugMap = ConstMap<typeof CATEGORY_SLUG>;
export type CategorySlug = ConstValue<typeof CATEGORY_SLUG>;

export const categorySlugSchema: ConstEnumSchema<CategorySlugMap> = createConstEnum(CATEGORY_SLUG);

type CategoryShape = {
  slug: ConstEnumSchema<CategorySlugMap>;
  name: z.ZodString;
  eventCount: z.ZodNumber;
};

export const categorySchema: z.ZodObject<CategoryShape> = z.object({
  slug: categorySlugSchema,
  name: z.string(),
  eventCount: z.number(),
});

export interface CategoryDto {
  slug: CategorySlug;
  name: string;
  eventCount: number;
}
