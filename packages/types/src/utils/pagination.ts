import { z } from "zod";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

// For incoming query parameters

function preprocessEmptyValue(val: unknown) {
  // ?key=val1&key=val2 -> last value wins
  if (Array.isArray(val)) {
    val = val.at(-1);
  }
  if (val === "" || val === undefined || val === null) return undefined;
  return val;
}

export const pageQuerySchema: z.ZodPreprocess<
  z.ZodDefault<z.ZodCoercedNumber<unknown>>,
  unknown
> = z.preprocess(preprocessEmptyValue, z.coerce.number().int().min(1).default(1));

export const pageSizeQuerySchema: z.ZodPreprocess<z.ZodDefault<z.ZodCoercedNumber<unknown>>> =
  z.preprocess(
    preprocessEmptyValue,
    z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  );

export const paginationQuerySchema: z.ZodObject<{
  page: typeof pageQuerySchema;
  pageSize: typeof pageSizeQuerySchema;
}> = z.object({
  page: pageQuerySchema,
  pageSize: pageSizeQuerySchema,
});

// For outgoing pagination metadata (strict numbers, no silent default)

export const paginationMetaSchema: z.ZodObject<{
  page: z.ZodInt;
  pageSize: z.ZodInt;
  totalItems: z.ZodInt;
  totalPages: z.ZodInt;
}> = z.object({
  page: z.int().min(1),
  pageSize: z.int().min(1).max(MAX_PAGE_SIZE),
  totalItems: z.int().min(0),
  totalPages: z.int().min(0),
});
