import { z } from "zod";
import { createUserSchema, emailSchema } from "./users";

export const signUpSchema: z.ZodObject<{
  email: z.ZodType<string>;
  password: z.ZodString;
}> = z.object({
  ...createUserSchema.shape,
});
export type SignUpDto = z.infer<typeof signUpSchema>;

export const signInSchema: z.ZodObject<{
  email: z.ZodType<string>;
  password: z.ZodString;
}> = z.object({
  email: emailSchema,
  password: z.string().min(1),
});
export type SignInDto = z.infer<typeof signInSchema>;

export const changePasswordSchema: z.ZodObject<{
  currentPassword: z.ZodString;
  newPassword: z.ZodString;
}> = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: createUserSchema.shape.password,
});
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export const forgotPasswordSchema: z.ZodObject<{
  email: z.ZodType<string>;
}> = z.object({
  email: emailSchema,
});
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema: z.ZodObject<{
  token: z.ZodString;
  newPassword: z.ZodString;
}> = z.object({
  token: z.string().min(1),
  newPassword: createUserSchema.shape.password,
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema: z.ZodObject<{
  token: z.ZodString;
}> = z.object({
  token: z.string().min(1),
});
export type VerifyEmailDto = z.infer<typeof verifyEmailSchema>;
