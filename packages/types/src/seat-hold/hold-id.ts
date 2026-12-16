import { z } from "zod";
import { idSchema } from "../primitives/id";

export const holdIdSchema: z.ZodUUID = idSchema;

export type HoldId = z.infer<typeof holdIdSchema>;
