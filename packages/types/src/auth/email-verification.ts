import { z } from "zod";
import { emailSchema } from "../primitives/credential";

export interface SendVerificationEmailDto {
  email: string;
}

export type SendVerificationEmailShape = {
  email: typeof emailSchema;
};

export const sendVerificationEmailSchema: z.ZodObject<SendVerificationEmailShape> = z.object({
  email: emailSchema,
});

export interface VerifyEmailDto {
  token: string;
}

export type VerifyEmailShape = {
  token: z.ZodString;
};

export const verifyEmailSchema: z.ZodObject<VerifyEmailShape> = z.object({
  token: z.string().min(1).describe("Token from verifying email"),
});
