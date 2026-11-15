import { z } from "zod";

export const createUserSchema: z.ZodObject<{
  email: z.ZodEmail;
  password: z.ZodString;
  name: z.ZodString;
}> = z.object({
  email: z.email().max(255),
  password: z.string().min(8),
  name: z.string().max(100),
});
export type CreateUserDto = z.infer<typeof createUserSchema>;
