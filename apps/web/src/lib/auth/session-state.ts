import type { UserResponse } from "@ticket-booking/types";

/**
 * Client mirror of the server-owned session. `unknown` is only the initial
 * client state; the server always resolves to `guest` or `authenticated`.
 */
export type AuthSession =
  | { status: "unknown"; user: null }
  | { status: "guest"; user: null }
  | { status: "authenticated"; user: UserResponse };

export type ConfirmedSession = Extract<AuthSession, { status: "guest" | "authenticated" }>;

export const unknownSession: AuthSession = { status: "unknown", user: null };

export const guestSession: ConfirmedSession = { status: "guest", user: null };
