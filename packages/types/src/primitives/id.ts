import { z } from "zod";

export type Id = string;

export const idSchema: z.ZodUUID = z.uuidv4();
