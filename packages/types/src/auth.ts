import { z } from "zod";
import { createUserSchema } from "./users";

export const signUpSchema: z.ZodObject<{
  email: z.ZodEmail;
  password: z.ZodString;
  name: z.ZodString;
}> = z.object({
  ...createUserSchema.shape,
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema: z.ZodObject<{
  email: z.ZodEmail;
  password: z.ZodString;
}> = z.object({
  email: z.email(),
  password: z.string().min(1),
});
export type SignInDto = z.infer<typeof signInSchema>;
