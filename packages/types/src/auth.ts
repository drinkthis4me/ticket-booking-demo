import { z } from "zod";
import { createUserSchema, emailSchema, userResponseSchema } from "./users";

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
  token: z.string().min(1).describe("Token from reset-password email"),
  newPassword: createUserSchema.shape.password,
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const sendVerificationEmailSchema: z.ZodObject<{
  email: z.ZodType<string>;
}> = z.object({
  email: emailSchema,
});
export type SendVerificationEmailDto = z.infer<typeof sendVerificationEmailSchema>;

export const verifyEmailSchema: z.ZodObject<{
  token: z.ZodString;
}> = z.object({
  token: z.string().min(1).describe("Token from verifying email"),
});
export type VerifyEmailDto = z.infer<typeof verifyEmailSchema>;

export const signUpResponseSchema: z.ZodObject<{
  email: z.ZodString;
}> = z.object({
  email: z
    .string()
    .describe(
      "The submitted address, returned even when an account already exists so sign-up cannot be used to enumerate users.",
    ),
});
export type SignUpResponse = z.infer<typeof signUpResponseSchema>;

export const signInResponseSchema: z.ZodObject<{
  id: z.ZodString;
  email: z.ZodType<string>;
  emailVerified: z.ZodBoolean;
  name: z.ZodNullable<z.ZodString>;
  role: z.ZodArray<z.ZodString>;
  createdAt: z.ZodISODateTime;
  updatedAt: z.ZodISODateTime;
  mfaRequired: z.ZodBoolean;
}> = userResponseSchema.extend({
  mfaRequired: z
    .boolean()
    .describe("True when this session still needs a second factor before it can be used."),
});
export type SignInResponse = z.infer<typeof signInResponseSchema>;

export const sessionResponseSchema: z.ZodObject<{
  id: z.ZodString;
  createdAt: z.ZodISODateTime;
  lastActiveAt: z.ZodISODateTime;
  current: z.ZodBoolean;
}> = z.object({
  id: z.string().describe("SHA-256 hash of the session token; the token itself is never stored."),
  createdAt: z.iso.datetime(),
  lastActiveAt: z.iso.datetime(),
  current: z.boolean().describe("Whether this is the session making the request."),
});
export type SessionResponse = z.infer<typeof sessionResponseSchema>;
