import { z } from "zod";
import { emailSchema } from "../primitives/credential";

export interface ForgotPasswordDto {
  email: string;
}

export type ForgotPasswordShape = {
  email: typeof emailSchema;
};

export const forgotPasswordSchema: z.ZodObject<ForgotPasswordShape> = z.object({
  email: emailSchema,
});
