import { Logger } from "@nestjs/common";
import { ProblemException } from "@/common/problem/problem.exception";
import type {
  EmailVerificationService,
  SessionRecord,
  SessionService,
  SignInService,
} from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SafeUser } from "../users/user.types";
import { AuthController } from "./auth.controller";
import type { CredentialsService } from "./credentials.service";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");
const UPDATED_AT = new Date("2026-01-01T00:00:00.000Z");

const user: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  emailVerified: true,
  role: ["customer"],
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
};

const currentSession: SessionRecord = {
  id: "session-1",
  userId: user.id,
  createdAt: CREATED_AT,
  expiresAt: new Date("2026-01-02T00:00:00.000Z"),
  lastActiveAt: UPDATED_AT,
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
  const emailVerification = {
    send: vi.fn(),
  };

  const controller = new AuthController(
    credentialsService as unknown as CredentialsService,
    signInService as unknown as SignInService,
    sessionService as unknown as SessionService,
    emailVerification as unknown as EmailVerificationService,
  );

  return { controller, credentialsService, signInService, sessionService, emailVerification };
}

describe("AuthController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("signUp", () => {
    const body = { email: user.email, password: "correct horse" };

    it("creates the account without starting a session", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.register.mockResolvedValue(user);

      await expect(controller.signUp(body)).resolves.toEqual({ email: body.email });

      expect(credentialsService.register).toHaveBeenCalledWith(user.email, "correct horse");
      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it("sends a verification link for a newly created account", async () => {
      const { controller, credentialsService, emailVerification } = createController();
      credentialsService.register.mockResolvedValue(user);

      await controller.signUp(body);

      expect(emailVerification.send).toHaveBeenCalledWith({
        id: user.id,
        email: user.email,
      });
    });

    it("does not send a verification link when the address is already taken", async () => {
      const { controller, credentialsService, emailVerification } = createController();
      credentialsService.register.mockResolvedValue(null);

      await controller.signUp(body);

      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it("still returns success when sending the verification link fails", async () => {
      const { controller, credentialsService, emailVerification } = createController();
      const error = vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
      credentialsService.register.mockResolvedValue(user);
      emailVerification.send.mockRejectedValue(new Error("redis unavailable"));

      await expect(controller.signUp(body)).resolves.toEqual({ email: body.email });

      expect(error).toHaveBeenCalledWith(expect.stringContaining("verification link"));
    });

    it("does not sign in when the address is already taken", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.register.mockResolvedValue(null);

      await expect(controller.signUp(body)).resolves.toEqual({ email: body.email });

      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it("does not sign in when the verification email could not be sent", async () => {
      const { controller, credentialsService, signInService, emailVerification } =
        createController();
      vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
      credentialsService.register.mockResolvedValue(user);
      emailVerification.send.mockRejectedValue(new Error("redis unavailable"));

      await expect(controller.signUp(body)).resolves.toEqual({ email: body.email });

      expect(signInService.signIn).not.toHaveBeenCalled();
    });
  });

  describe("signIn", () => {
    it("starts a password session for valid credentials", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.verify.mockResolvedValue(user);
      signInService.signIn.mockResolvedValue({ session: { mfa: "verified" } });

      await expect(
        controller.signIn({ email: user.email, password: "correct horse" }),
      ).resolves.toEqual({
        mfaRequired: false,
        ...user,
      });

      expect(credentialsService.verify).toHaveBeenCalledWith(user.email, "correct horse");
      expect(signInService.signIn).toHaveBeenCalledWith("user-1", { method: "password" });
    });

    it("rejects invalid credentials without creating a session", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.verify.mockResolvedValue(null);

      const error = await controller
        .signIn({ email: user.email, password: "wrong" })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_CREDENTIALS");

      expect(signInService.signIn).not.toHaveBeenCalled();
    });

    it("rejects an unverified account without creating a session", async () => {
      const { controller, credentialsService, signInService } = createController();
      credentialsService.verify.mockResolvedValue({ ...user, emailVerified: false });
      const error = await controller
        .signIn({ email: user.email, password: "correct horse" })
        .catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_CREDENTIALS");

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
        new ProblemException({
          status: 401,
          code: "INVALID_CURRENT_PASSWORD",
          detail: "Current password is incorrect.",
        }),
      );

      const error = await controller
        .changePassword("user-1", currentSession, {
          currentPassword: "wrong",
          newPassword: "new password",
        })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);

      expect(sessionService.revokeAll).not.toHaveBeenCalled();
      expect(signInService.rotateSession).not.toHaveBeenCalled();
    });
  });
});
