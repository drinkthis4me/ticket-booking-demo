import { z } from "zod";
import { createUserSchema } from "./users";

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}

export type ResetPasswordShape = {
  token: z.ZodString;
  newPassword: z.ZodString;
};

export const resetPasswordSchema: z.ZodObject<ResetPasswordShape> = z.object({
  token: z.string().min(1).describe("Token from reset-password email"),
  newPassword: createUserSchema.shape.password,
});
