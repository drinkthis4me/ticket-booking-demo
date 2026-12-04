import { ProblemException } from "@/common/problem/problem.exception";
import type { PasswordResetService } from "@nestjs/authentication";
import { describe, expect, it, vi } from "vitest";
import { PasswordResetController } from "./password-reset.controller";

function createController() {
  const passwordReset = {
    request: vi.fn(),
    reset: vi.fn(),
  };
  const controller = new PasswordResetController(passwordReset as unknown as PasswordResetService);

  return { controller, passwordReset };
}

describe("PasswordResetController", () => {
  describe("request", () => {
    it("passes the address to the fire-and-forget service", () => {
      const { controller, passwordReset } = createController();

      expect(controller.request({ email: "ada@example.com" })).toBeUndefined();
      expect(passwordReset.request).toHaveBeenCalledWith("ada@example.com");
    });
  });

  describe("confirm", () => {
    const body = { token: "one-time-token", newPassword: "new password" };

    it("sets the password without signing the browser in", async () => {
      const { controller, passwordReset } = createController();
      passwordReset.reset.mockResolvedValue({ userId: "user-1" });

      await expect(controller.confirm(body)).resolves.toBeUndefined();
      expect(passwordReset.reset).toHaveBeenCalledWith("one-time-token", "new password");
    });

    it("rejects an unknown, used or expired token", async () => {
      const { controller, passwordReset } = createController();
      passwordReset.reset.mockResolvedValue(null);

      const error = await controller.confirm(body).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_OR_EXPIRED_RESET_LINK");
    });
  });
});
