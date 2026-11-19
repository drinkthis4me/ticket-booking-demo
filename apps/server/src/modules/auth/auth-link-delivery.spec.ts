import { Logger } from "@nestjs/common";
import type { EmailVerificationLink, PasswordResetLink } from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DevConsoleAuthLinkDelivery } from "./auth-link-delivery";

const EXPIRES_AT = new Date("2026-01-01T01:00:00.000Z");

const resetLink: PasswordResetLink = {
  userId: "user-1",
  email: "ada@example.com",
  url: "http://localhost:3000/reset-password?token=secret",
  expiresAt: EXPIRES_AT,
};

const verificationLink: EmailVerificationLink = {
  userId: "user-1",
  email: "ada@example.com",
  url: "http://localhost:3000/verify-email?token=secret",
  expiresAt: EXPIRES_AT,
};

describe("DevConsoleAuthLinkDelivery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("prints a password reset link with its expiry", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);

    await new DevConsoleAuthLinkDelivery().deliverPasswordReset(resetLink);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Password reset"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(resetLink.url));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(EXPIRES_AT.toISOString()));
  });

  it("prints an email verification link with its expiry", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);

    await new DevConsoleAuthLinkDelivery().deliverEmailVerification(verificationLink);

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Email verification"));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(verificationLink.url));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining(EXPIRES_AT.toISOString()));
  });
});
