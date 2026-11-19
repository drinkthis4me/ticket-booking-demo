import type { AuthenticationRegistry, EmailVerificationLink } from "@nestjs/authentication";
import type { UsersService } from "../users/users.service";
import { describe, expect, it, vi } from "vitest";
import type { AuthLinkDelivery } from "./auth-link-delivery";
import { EmailVerificationAccountHandler } from "./email-verification.handler";

const link: EmailVerificationLink = {
  userId: "user-1",
  email: "ada@example.com",
  url: "http://localhost:3000/verify-email?token=secret",
  expiresAt: new Date("2026-01-01T01:00:00.000Z"),
};

function createHandler() {
  const users = { markEmailVerified: vi.fn() };
  const delivery = { deliverEmailVerification: vi.fn() };
  const registry = { registerHandler: vi.fn() };

  const handler = new EmailVerificationAccountHandler(
    users as unknown as UsersService,
    delivery as unknown as AuthLinkDelivery,
    registry as unknown as AuthenticationRegistry,
  );

  return { handler, users, delivery, registry };
}

describe("EmailVerificationAccountHandler", () => {
  it("registers itself as the email verification handler", () => {
    const { handler, registry } = createHandler();

    expect(registry.registerHandler).toHaveBeenCalledWith("emailVerification", handler);
  });

  it("hands links to the configured delivery channel", async () => {
    const { handler, delivery } = createHandler();

    await handler.send(link);

    expect(delivery.deliverEmailVerification).toHaveBeenCalledWith(link);
  });

  it("marks only the address the link was sent to as verified", async () => {
    const { handler, users } = createHandler();
    users.markEmailVerified.mockResolvedValue(true);

    await expect(handler.markVerified("user-1", "ada@example.com")).resolves.toBe(true);
    expect(users.markEmailVerified).toHaveBeenCalledWith("user-1", "ada@example.com");
  });

  it("uses the user's stored verified flag by default", () => {
    const { handler } = createHandler();

    expect(handler.isVerified({ emailVerified: true })).toBe(true);
    expect(handler.isVerified({ emailVerified: false })).toBe(false);
  });
});
