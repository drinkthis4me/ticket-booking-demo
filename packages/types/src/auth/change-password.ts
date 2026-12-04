import { z } from "zod";
import { createUserSchema } from "./users";

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}

export type ChangePasswordShape = {
  currentPassword: z.ZodString;
  newPassword: z.ZodString;
};

export const changePasswordSchema: z.ZodObject<ChangePasswordShape> = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: createUserSchema.shape.password,
});
