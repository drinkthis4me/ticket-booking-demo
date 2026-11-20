import { z } from "zod";

export const emailSchema: z.ZodType<string> = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254))
  .describe("Email with max length of 254. Normalized before validating.");

export const passwordSchema: z.ZodString = z.string().min(8).max(128);

export const createUserSchema: z.ZodObject<{
  email: z.ZodType<string>;
  password: z.ZodString;
}> = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type CreateUserDto = z.infer<typeof createUserSchema>;

/** Public user shape returned by the API. Dates are ISO-8601 strings on the wire. */
export const userResponseSchema: z.ZodObject<{
  id: z.ZodString;
  email: z.ZodType<string>;
  emailVerified: z.ZodBoolean;
  name: z.ZodNullable<z.ZodString>;
  role: z.ZodArray<z.ZodString>;
  createdAt: z.ZodISODateTime;
  updatedAt: z.ZodISODateTime;
}> = z.object({
  id: z.string(),
  email: emailSchema,
  emailVerified: z.boolean(),
  name: z.string().nullable(),
  role: z.array(z.string()),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type UserResponse = z.infer<typeof userResponseSchema>;
