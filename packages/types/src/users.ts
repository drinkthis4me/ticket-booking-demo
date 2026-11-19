import { z } from "zod";

// Normalize before validating, so "  Foo@Example.COM " is a valid address too.
export const emailSchema: z.ZodType<string> = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const passwordSchema: z.ZodString = z.string().min(8).max(128);

export const createUserSchema: z.ZodObject<{
  email: z.ZodType<string>;
  password: z.ZodString;
}> = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type CreateUserDto = z.infer<typeof createUserSchema>;
