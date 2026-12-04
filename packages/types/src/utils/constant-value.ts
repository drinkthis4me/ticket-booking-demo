import { z } from "zod";

export type ConstMap<T extends Record<string, string>> = Readonly<T>;

export type ConstValue<T extends Record<string, string>> = T[keyof T];

export type ConstEnumSchema<T extends Record<string, string>> = z.ZodEnum<T>;

export function createConstEnum<T extends Record<string, string>>(entries: T): ConstEnumSchema<T> {
  return z.enum(entries);
}
