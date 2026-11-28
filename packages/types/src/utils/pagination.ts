import { z } from "zod";
import { preprocessEmptyValue } from "./preprocess-empty-value";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

export const pageQuerySchema: z.ZodPreprocess<
  z.ZodDefault<z.ZodCoercedNumber<unknown>>,
  unknown
> = z.preprocess(preprocessEmptyValue, z.coerce.number().int().min(1).default(1));

export const pageSizeQuerySchema: z.ZodPreprocess<z.ZodDefault<z.ZodCoercedNumber<unknown>>> =
  z.preprocess(
    preprocessEmptyValue,
    z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  );

// For incoming query parameters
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
