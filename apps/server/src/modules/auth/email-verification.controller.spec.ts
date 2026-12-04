import { Logger } from "@nestjs/common";
import { ProblemException } from "@/common/problem/problem.exception";
import type { EmailVerificationService } from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SafeUser } from "../users/user.types";
import type { UsersService } from "../users/users.service";
import { EmailVerificationController } from "./email-verification.controller";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

const unverifiedUser: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  emailVerified: false,
  name: "Ada",
  role: ["customer"],
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
};

function createController() {
  const usersService = {
    findByEmail: vi.fn(),
  };
  const emailVerification = {
    send: vi.fn(),
    verify: vi.fn(),
  };
  const controller = new EmailVerificationController(
    usersService as unknown as UsersService,
    emailVerification as unknown as EmailVerificationService,
  );

  return { controller, usersService, emailVerification };
}

describe("EmailVerificationController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("send", () => {
    const body = { email: unverifiedUser.email };

    it("looks up the address and sends a link using the stored user", async () => {
      const { controller, usersService, emailVerification } = createController();
      usersService.findByEmail.mockResolvedValue(unverifiedUser);

      await expect(controller.send(body)).resolves.toBeUndefined();

      expect(usersService.findByEmail).toHaveBeenCalledWith(unverifiedUser.email);
      expect(emailVerification.send).toHaveBeenCalledWith({
        id: unverifiedUser.id,
        email: unverifiedUser.email,
      });
    });

    it("does nothing for an unknown address", async () => {
      const { controller, usersService, emailVerification } = createController();
      usersService.findByEmail.mockResolvedValue(null);

      await expect(controller.send(body)).resolves.toBeUndefined();

      expect(usersService.findByEmail).toHaveBeenCalledWith(unverifiedUser.email);
      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it("does nothing when the address is already verified", async () => {
      const { controller, usersService, emailVerification } = createController();
      usersService.findByEmail.mockResolvedValue({ ...unverifiedUser, emailVerified: true });

      await expect(controller.send(body)).resolves.toBeUndefined();

      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it("still responds and logs the failure when delivery fails", async () => {
      const { controller, usersService, emailVerification } = createController();
      const error = vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
      usersService.findByEmail.mockResolvedValue(unverifiedUser);
      emailVerification.send.mockRejectedValue(new Error("redis unavailable"));

      await expect(controller.send(body)).resolves.toBeUndefined();

      expect(error).toHaveBeenCalledWith(
        expect.stringContaining(unverifiedUser.id),
        expect.any(String),
      );
    });
  });

  describe("verify", () => {
    it("confirms a valid token", async () => {
      const { controller, emailVerification } = createController();
      emailVerification.verify.mockResolvedValue({
        userId: unverifiedUser.id,
        email: unverifiedUser.email,
      });

      await expect(controller.verify({ token: "one-time-token" })).resolves.toBeUndefined();
      expect(emailVerification.verify).toHaveBeenCalledWith("one-time-token");
    });

    it("rejects an unknown, used or expired token", async () => {
      const { controller, emailVerification } = createController();
      emailVerification.verify.mockResolvedValue(null);

      const error = await controller.verify({ token: "one-time-token" }).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_OR_EXPIRED_VERIFICATION_LINK");
    });
  });
});
