import type { User } from "@/generated/prisma/client";

/** A user row without the password hash: everything that may leave the server. */
export type SafeUser = Omit<User, "passwordHash">;
