import { z } from "zod";

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  DATABASE_URL: z.string().min(1),
  REDIS_HOST: z.string().min(1).default("127.0.0.1"),
  REDIS_PORT: z.coerce.number().int().min(1).max(65535).default(6379),
  APP_URL: z.url(),
  // Number of trusted reverse proxies in front of the API. The Next.js dev
  // server proxies /api, so its X-Forwarded-For is the client address by
  // default. Set 0 when the API is exposed directly.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),

  // Seat holds
  HOLD_TTL_SECONDS: z.coerce.number().int().min(30).max(86_400).default(600),
  HOLD_MAX_SEATS: z.coerce.number().int().min(1).max(100).default(8),
  HOLD_PENDING_STALE_SECONDS: z.coerce.number().int().min(5).max(3_600).default(60),

  // Ticket QR
  TICKET_QR_SECRET: z.string().min(16),
});

export type Env = z.infer<typeof envSchema>;
