import { z } from "zod";
import { emailSchema } from "../primitives/credential";

export interface SignInDto {
  email: string;
  password: string;
}

export type SignInShape = {
  email: typeof emailSchema;
  password: z.ZodString;
};

export const signInSchema: z.ZodObject<SignInShape> = z.object({
  email: emailSchema,
  password: z.string().min(1),
});
