import type { AuthenticationRegistry, SessionRecord } from "@nestjs/authentication";
import { describe, expect, it, vi } from "vitest";
import type { SafeUser } from "@/modules/users/user.types";
import type { UsersService } from "@/modules/users/users.service";
import { SessionAuth } from "./session-auth.provider";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

const user: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  emailVerified: true,
  role: ["customer"],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

const session: SessionRecord = {
  id: "session-1",
  userId: user.id,
  createdAt: CREATED_AT,
  expiresAt: new Date("2026-01-02T00:00:00.000Z"),
  lastActiveAt: CREATED_AT,
};

function createProvider() {
  const usersService = { findById: vi.fn() };
  const registry = { registerProvider: vi.fn() };

  const provider = new SessionAuth(
    usersService as unknown as UsersService,
    registry as unknown as AuthenticationRegistry,
  );

  return { provider, usersService, registry };
}

describe("SessionAuth", () => {
  it("registers itself with the authentication registry", () => {
    const { provider, registry } = createProvider();

    expect(registry.registerProvider).toHaveBeenCalledWith(provider);
  });

  it("loads the user of the session from the users service", async () => {
    const { provider, usersService } = createProvider();
    usersService.findById.mockResolvedValue(user);

    await expect(provider.validate(session)).resolves.toEqual(user);

    expect(usersService.findById).toHaveBeenCalledWith("user-1");
  });

  it("returns null when the user was deleted, ending the session", async () => {
    const { provider, usersService } = createProvider();
    usersService.findById.mockResolvedValue(null);

    await expect(provider.validate(session)).resolves.toBeNull();
  });
});
