import { z } from "zod";
import { isoDatetimeSchema } from "../utils";

export interface SessionResponse {
  id: string;
  createdAt: string;
  lastActiveAt: string;
  current: boolean;
}

export type SessionResponseShape = {
  id: z.ZodString;
  createdAt: typeof isoDatetimeSchema;
  lastActiveAt: typeof isoDatetimeSchema;
  current: z.ZodBoolean;
};

export const sessionResponseSchema: z.ZodObject<SessionResponseShape> = z.object({
  id: z.string().describe("SHA-256 hash of the session token; the token itself is never stored."),
  createdAt: isoDatetimeSchema,
  lastActiveAt: isoDatetimeSchema,
  current: z.boolean().describe("Whether this is the session making the request."),
});
