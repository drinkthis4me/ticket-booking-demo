import { z } from "zod";

const CATEGORY_SLUG = {
  concerts: "concerts",
  comedy: "comedy",
  theater: "theater",
  sports: "sports",
  festivals: "festivals",
} as const;

export type CategorySlug = (typeof CATEGORY_SLUG)[keyof typeof CATEGORY_SLUG];

export const categorySlugSchema: z.ZodEnum<Record<CategorySlug, CategorySlug>> = z.enum(
  Object.values(CATEGORY_SLUG),
);

export const categorySchema: z.ZodObject<{
  slug: typeof categorySlugSchema;
  name: z.ZodString;
  eventCount: z.ZodNumber;
}> = z.object({
  slug: categorySlugSchema,
  name: z.string(),
  eventCount: z.number(),
});
export type CategoryDto = z.infer<typeof categorySchema>;
