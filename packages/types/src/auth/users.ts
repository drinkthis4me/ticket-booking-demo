import { z } from "zod";
import { emailSchema, passwordSchema } from "../primitives/credential";
import { isoDatetimeSchema } from "../utils";

export { emailSchema as userEmailSchema, passwordSchema as userPasswordSchema };

// --- Create User ---

export interface CreateUserDto {
  email: string;
  password: string;
}

export type CreateUserShape = {
  email: typeof emailSchema;
  password: z.ZodString;
};

export const createUserSchema: z.ZodObject<CreateUserShape> = z.object({
  email: emailSchema,
  password: passwordSchema,
});

// --- User Response ---

export interface UserResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  role: string[];
  createdAt: string;
  updatedAt: string;
}

export type UserResponseShape = {
  id: z.ZodString;
  email: typeof emailSchema;
  emailVerified: z.ZodBoolean;
  name: z.ZodNullable<z.ZodString>;
  role: z.ZodArray<z.ZodString>;
  createdAt: typeof isoDatetimeSchema;
  updatedAt: typeof isoDatetimeSchema;
};

export const userResponseSchema: z.ZodObject<UserResponseShape> = z.object({
  id: z.string(),
  email: emailSchema,
  emailVerified: z.boolean(),
  name: z.string().nullable(),
  role: z.array(z.string()),
  createdAt: isoDatetimeSchema,
  updatedAt: isoDatetimeSchema,
});
