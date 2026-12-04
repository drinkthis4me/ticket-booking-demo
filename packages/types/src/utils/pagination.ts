import { z } from "zod";
import { preprocessEmptyValue } from "./preprocess-empty-value";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

// Reusable type for query params preprocessed and defaulted to a coerced number
export type QueryCoercedNumberSchema = z.ZodPreprocess<
  z.ZodDefault<z.ZodCoercedNumber<unknown>>,
  unknown
>;

export const pageQuerySchema: QueryCoercedNumberSchema = z.preprocess(
  preprocessEmptyValue,
  z.coerce.number().int().min(1).default(1),
);

export const pageSizeQuerySchema: QueryCoercedNumberSchema = z.preprocess(
  preprocessEmptyValue,
  z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
);

// --- Incoming Query Params ---

export interface PaginationQueryDto {
  page: number;
  pageSize: number;
}

export type PaginationQueryShape = {
  page: typeof pageQuerySchema;
  pageSize: typeof pageSizeQuerySchema;
};

export const paginationQuerySchema: z.ZodObject<PaginationQueryShape> = z.object({
  page: pageQuerySchema,
  pageSize: pageSizeQuerySchema,
});

// --- Outgoing Pagination Metadata (strict numbers, no silent default) ---

export interface PaginationMetaDto {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export type PaginationMetaShape = {
  page: z.ZodInt;
  pageSize: z.ZodInt;
  totalItems: z.ZodInt;
  totalPages: z.ZodInt;
};

export const paginationMetaSchema: z.ZodObject<PaginationMetaShape> = z.object({
  page: z.int().min(1),
  pageSize: z.int().min(1).max(MAX_PAGE_SIZE),
  totalItems: z.int().min(0),
  totalPages: z.int().min(0),
});
