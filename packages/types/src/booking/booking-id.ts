import { z } from "zod";
import { idSchema } from "../primitives/id";

export const bookingIdSchema: z.ZodUUID = idSchema;
