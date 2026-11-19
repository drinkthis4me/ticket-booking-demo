import type { AuthenticationRegistry, PasswordResetLink } from "@nestjs/authentication";
import type { UsersService } from "../users/users.service";
import { describe, expect, it, vi } from "vitest";
import { PasswordResetAccountHandler } from "./password-reset.handler";
import type { AuthLinkDelivery } from "./auth-link-delivery";

const link: PasswordResetLink = {
  userId: "user-1",
  email: "ada@example.com",
  url: "http://localhost:3000/reset-password?token=secret",
  expiresAt: new Date("2026-01-01T01:00:00.000Z"),
};

function createHandler() {
  const users = {
    findByEmailForAuth: vi.fn(),
    updateUserPasswordHash: vi.fn(),
  };
  const delivery = { deliverPasswordReset: vi.fn() };
  const registry = { registerHandler: vi.fn() };

  const handler = new PasswordResetAccountHandler(
    users as unknown as UsersService,
    delivery as unknown as AuthLinkDelivery,
    registry as unknown as AuthenticationRegistry,
  );

  return { handler, users, delivery, registry };
}

describe("PasswordResetAccountHandler", () => {
  it("registers itself as the password reset handler", () => {
    const { handler, registry } = createHandler();

    expect(registry.registerHandler).toHaveBeenCalledWith("passwordReset", handler);
  });

  it("looks accounts up with the full auth record", async () => {
    const { handler, users } = createHandler();
    const account = { id: "user-1", email: "ada@example.com", passwordHash: "hash" };
    users.findByEmailForAuth.mockResolvedValue(account);

    await expect(handler.findUser("ada@example.com")).resolves.toBe(account);
    expect(users.findByEmailForAuth).toHaveBeenCalledWith("ada@example.com");
  });

  it("writes new hashes through UsersService", async () => {
    const { handler, users } = createHandler();

    await handler.updatePassword("user-1", "new-hash");

    expect(users.updateUserPasswordHash).toHaveBeenCalledWith("user-1", "new-hash");
  });

  it("hands links to the configured delivery channel", async () => {
    const { handler, delivery } = createHandler();

    await handler.send(link);

    expect(delivery.deliverPasswordReset).toHaveBeenCalledWith(link);
  });
});
