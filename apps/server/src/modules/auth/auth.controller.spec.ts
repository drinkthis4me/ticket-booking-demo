import { Logger, UnauthorizedException } from "@nestjs/common";
import type { SessionRecord, SessionService, SignInService } from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SafeUser } from "../users/user.types";
import { AuthController } from "./auth.controller";
import type { CredentialsService } from "./credentials.service";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

const user: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  createdAt: CREATED_AT,
};

const currentSession: SessionRecord = {
  id: "session-1",
  userId: user.id,
  createdAt: CREATED_AT,
  expiresAt: new Date("2026-01-02T00:00:00.000Z"),
  lastActiveAt: CREATED_AT,
};

function createController() {
  const credentialsService = {
    register: vi.fn(),
    verify: vi.fn(),
    changePassword: vi.fn(),
  };
  const signInService = {
    signIn: vi.fn(),
    rotateSession: vi.fn(),
  };
  const sessionService = {
    revokeAll: vi.fn(),
  };

  const controller = new AuthController(
    credentialsService as unknown as CredentialsService,
    signInService as unknown as SignInService,
    sessionService as unknown as SessionService,
  );

  return { controller, credentialsService, signInService, sessionService };
}

describe("AuthController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("signUp", () => {
    const body = { email: user.email, password: "correct horse", name: user.name };

    it("creates the account and signs the new user in", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.register.mockResolvedValue(user);
      signInService.signIn.mockResolvedValue(undefined);

      await expect(controller.signUp(body)).resolves.toEqual({
        email: user.email,
        name: user.name,
      });

      expect(credentialsService.register).toHaveBeenCalledWith(
        user.email,
        "correct horse",
        user.name,
      );
      expect(signInService.signIn).toHaveBeenCalledWith("user-1", { method: "password" });
    });

    it("answers the same way when the address is already taken, without signing in", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.register.mockResolvedValue(null);

      await expect(controller.signUp(body)).resolves.toEqual({
        email: user.email,
        name: user.name,
      });

      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it("still returns success when auto sign-in fails after the account was created", async () => {
      const { controller, credentialsService, signInService } = createController();
      const error = vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
      credentialsService.register.mockResolvedValue(user);
      signInService.signIn.mockRejectedValue(new Error("redis unavailable"));

      await expect(controller.signUp(body)).resolves.toEqual({
        email: user.email,
        name: user.name,
      });

      expect(error).toHaveBeenCalledWith(expect.stringContaining("after sign-up"));
    });
  });

  describe("signIn", () => {
    it("starts a password session for valid credentials", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.verify.mockResolvedValue(user);
      signInService.signIn.mockResolvedValue(undefined);

      await expect(
        controller.signIn({ email: user.email, password: "correct horse" }),
      ).resolves.toEqual({
        email: user.email,
        name: user.name,
      });

      expect(credentialsService.verify).toHaveBeenCalledWith(user.email, "correct horse");
      expect(signInService.signIn).toHaveBeenCalledWith("user-1", { method: "password" });
    });

    it("rejects invalid credentials without creating a session", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.verify.mockResolvedValue(null);

      await expect(
        controller.signIn({ email: user.email, password: "wrong" }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(signInService.signIn).not.toHaveBeenCalled();
    });
  });

  describe("changePassword", () => {
    it("changes the password, ends other sessions, then rotates this one", async () => {
      const { controller, credentialsService, signInService, sessionService } = createController();
      credentialsService.changePassword.mockResolvedValue(undefined);
      sessionService.revokeAll.mockResolvedValue(undefined);
      signInService.rotateSession.mockResolvedValue(undefined);

      await controller.changePassword("user-1", currentSession, {
        currentPassword: "old password",
        newPassword: "new password",
      });

      expect(credentialsService.changePassword).toHaveBeenCalledWith(
        "user-1",
        "old password",
        "new password",
      );
      expect(sessionService.revokeAll).toHaveBeenCalledWith("user-1", {
        except: currentSession.id,
      });
      expect(signInService.rotateSession).toHaveBeenCalledTimes(1);
      expect(credentialsService.changePassword.mock.invocationCallOrder[0]).toBeLessThan(
        sessionService.revokeAll.mock.invocationCallOrder[0]!,
      );
      expect(sessionService.revokeAll.mock.invocationCallOrder[0]).toBeLessThan(
        signInService.rotateSession.mock.invocationCallOrder[0]!,
      );
    });

    it("does not revoke sessions when the current password is wrong", async () => {
      const { controller, credentialsService, signInService, sessionService } = createController();
      credentialsService.changePassword.mockRejectedValue(
        new UnauthorizedException("Current password is incorrect"),
      );

      await expect(
        controller.changePassword("user-1", currentSession, {
          currentPassword: "wrong",
          newPassword: "new password",
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(sessionService.revokeAll).not.toHaveBeenCalled();
      expect(signInService.rotateSession).not.toHaveBeenCalled();
    });
  });
});
