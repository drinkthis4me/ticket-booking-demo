import { BadRequestException } from "@nestjs/common";
import type { EmailVerificationService } from "@nestjs/authentication";
import { describe, expect, it, vi } from "vitest";
import { EmailVerificationController } from "./email-verification.controller";

function createController() {
  const emailVerification = {
    send: vi.fn(),
    verify: vi.fn(),
  };
  const controller = new EmailVerificationController(
    emailVerification as unknown as EmailVerificationService,
  );

  return { controller, emailVerification };
}

describe("EmailVerificationController", () => {
  describe("send", () => {
    it("sends a link to the address on the session's user", async () => {
      const { controller, emailVerification } = createController();

      await controller.send("user-1", "ada@example.com");

      expect(emailVerification.send).toHaveBeenCalledWith({
        id: "user-1",
        email: "ada@example.com",
      });
    });
  });

  describe("verify", () => {
    it("confirms a valid token", async () => {
      const { controller, emailVerification } = createController();
      emailVerification.verify.mockResolvedValue({
        userId: "user-1",
        email: "ada@example.com",
      });

      await expect(controller.verify({ token: "one-time-token" })).resolves.toBeUndefined();
      expect(emailVerification.verify).toHaveBeenCalledWith("one-time-token");
    });

    it("rejects an unknown, used or expired token", async () => {
      const { controller, emailVerification } = createController();
      emailVerification.verify.mockResolvedValue(null);

      await expect(controller.verify({ token: "one-time-token" })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
