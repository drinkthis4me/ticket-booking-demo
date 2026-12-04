import { z } from "zod";
import { idSchema, type Id } from "../primitives/id";

export const eventIdSchema: z.ZodUUID = idSchema;

export type EventId = Id;
