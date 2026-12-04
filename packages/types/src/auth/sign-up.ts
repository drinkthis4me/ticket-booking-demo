import { z } from "zod";
import { createUserSchema, type CreateUserShape } from "./users";

export interface SignUpDto {
  email: string;
  password: string;
}

export type SignUpShape = CreateUserShape;

export const signUpSchema: z.ZodObject<SignUpShape> = z.object({
  ...createUserSchema.shape,
});
