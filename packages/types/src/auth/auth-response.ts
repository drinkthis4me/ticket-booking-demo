import { z } from "zod";
import { userResponseSchema } from "./users";
import type { UserResponse, UserResponseShape } from "./users";

export interface SignUpResponse {
  email: string;
}

export type SignUpResponseShape = {
  email: z.ZodString;
};

export const signUpResponseSchema: z.ZodObject<SignUpResponseShape> = z.object({
  email: z
    .string()
    .describe(
      "The submitted address, returned even when an account already exists so sign-up cannot be used to enumerate users.",
    ),
});

export interface SignInResponse extends UserResponse {
  mfaRequired: boolean;
}

export type SignInResponseShape = UserResponseShape & {
  mfaRequired: z.ZodBoolean;
};

export const signInResponseSchema: z.ZodObject<SignInResponseShape> = userResponseSchema.extend({
  mfaRequired: z
    .boolean()
    .describe("True when this session still needs a second factor before it can be used."),
});
