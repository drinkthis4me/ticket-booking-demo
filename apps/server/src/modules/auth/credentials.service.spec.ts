import { Logger } from "@nestjs/common";
import { ProblemException } from "@/common/problem/problem.exception";
import type { PasswordHasher } from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Prisma, type User } from "@/generated/prisma/client";
import type { SafeUser } from "../users/user.types";
import type { UsersService } from "../users/users.service";
import { CredentialsService } from "./credentials.service";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");
const UPDATED_AT = new Date("2026-01-01T00:00:00.000Z");

const safeUser: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  emailVerified: true,
  role: ["customer"],
  createdAt: CREATED_AT,
  updatedAt: UPDATED_AT,
};

const authUser: User = {
  ...safeUser,
  passwordHash: "stored-hash",
};

function uniqueConstraintError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
    code: "P2002",
    clientVersion: "test",
  });
}

function createService() {
  const usersService = {
    findByEmail: vi.fn(),
    createUser: vi.fn(),
    findByEmailForAuth: vi.fn(),
    findByIdForAuth: vi.fn(),
    updateUserPasswordHash: vi.fn(),
  };
  const passwordHasher = {
    hash: vi.fn(),
    verify: vi.fn(),
    needsRehash: vi.fn(),
  };

  const service = new CredentialsService(
    usersService as unknown as UsersService,
    passwordHasher as unknown as PasswordHasher,
  );

  return { service, usersService, passwordHasher };
}

describe("CredentialsService", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("register", () => {
    it("hashes before looking the address up", async () => {
      const { service, usersService, passwordHasher } = createService();
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.findByEmail.mockResolvedValue(safeUser);

      await service.register("ada@example.com", "correct horse");

      expect(passwordHasher.hash).toHaveBeenCalledWith("correct horse");
      expect(passwordHasher.hash.mock.invocationCallOrder[0]).toBeLessThan(
        usersService.findByEmail.mock.invocationCallOrder[0]!,
      );
    });

    it("returns null for an address that already has an account", async () => {
      const { service, usersService, passwordHasher } = createService();
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.findByEmail.mockResolvedValue(safeUser);

      await expect(service.register("ada@example.com", "correct horse")).resolves.toBeNull();

      expect(usersService.createUser).not.toHaveBeenCalled();
    });

    it("creates the account with the hashed password", async () => {
      const { service, usersService, passwordHasher } = createService();
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockResolvedValue(safeUser);

      await expect(service.register("ada@example.com", "correct horse")).resolves.toEqual(safeUser);

      expect(usersService.createUser).toHaveBeenCalledWith({
        email: "ada@example.com",
        passwordHash: "new-hash",
      });
    });

    it("returns null when a concurrent sign-up wins the unique constraint", async () => {
      const { service, usersService, passwordHasher } = createService();
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockRejectedValue(uniqueConstraintError());

      await expect(service.register("ada@example.com", "correct horse")).resolves.toBeNull();
    });

    it("rethrows errors that are not a unique-constraint violation", async () => {
      const { service, usersService, passwordHasher } = createService();
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockRejectedValue(new Error("database unavailable"));

      await expect(service.register("ada@example.com", "correct horse")).rejects.toThrow(
        "database unavailable",
      );
    });
  });

  describe("verify", () => {
    it("returns null for an unknown address but still checks a dummy hash", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByEmailForAuth.mockResolvedValue(null);
      passwordHasher.verify.mockResolvedValue(false);

      await expect(service.verify("missing@example.com", "guess")).resolves.toBeNull();

      expect(passwordHasher.verify).toHaveBeenCalledWith("guess", undefined);
      expect(passwordHasher.needsRehash).not.toHaveBeenCalled();
      expect(usersService.updateUserPasswordHash).not.toHaveBeenCalled();
    });

    it("returns null when the password is wrong", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByEmailForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(false);

      await expect(service.verify("ada@example.com", "wrong")).resolves.toBeNull();

      expect(passwordHasher.needsRehash).not.toHaveBeenCalled();
      expect(usersService.updateUserPasswordHash).not.toHaveBeenCalled();
    });

    it("returns the user without the password hash on a valid sign-in", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByEmailForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(false);

      await expect(service.verify("ada@example.com", "correct horse")).resolves.toEqual(safeUser);

      expect(usersService.updateUserPasswordHash).not.toHaveBeenCalled();
    });

    it("upgrades a hash that uses weaker parameters", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByEmailForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(true);
      passwordHasher.hash.mockResolvedValue("upgraded-hash");
      usersService.updateUserPasswordHash.mockResolvedValue(undefined);

      await expect(service.verify("ada@example.com", "correct horse")).resolves.toEqual(safeUser);

      expect(usersService.updateUserPasswordHash).toHaveBeenCalledWith("user-1", "upgraded-hash");
    });

    it("signs in even when the opportunistic rehash fails", async () => {
      const { service, usersService, passwordHasher } = createService();
      const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
      usersService.findByEmailForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.needsRehash.mockReturnValue(true);
      passwordHasher.hash.mockResolvedValue("upgraded-hash");
      usersService.updateUserPasswordHash.mockRejectedValue(new Error("database unavailable"));

      await expect(service.verify("ada@example.com", "correct horse")).resolves.toEqual(safeUser);

      expect(warn).toHaveBeenCalledWith(expect.stringContaining("Could not rehash"));
    });
  });

  describe("changePassword", () => {
    it("rejects when the user no longer exists", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByIdForAuth.mockResolvedValue(null);
      passwordHasher.verify.mockResolvedValue(false);

      const error = await service
        .changePassword("user-1", "current", "new password")
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_CURRENT_PASSWORD");

      expect(passwordHasher.verify).toHaveBeenCalledWith("current", undefined);
      expect(usersService.updateUserPasswordHash).not.toHaveBeenCalled();
    });

    it("rejects when the current password is wrong", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByIdForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(false);

      const error = await service
        .changePassword("user-1", "wrong", "new password")
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("INVALID_CURRENT_PASSWORD");

      expect(usersService.updateUserPasswordHash).not.toHaveBeenCalled();
    });

    it("stores a hash of the new password when the current one matches", async () => {
      const { service, usersService, passwordHasher } = createService();
      usersService.findByIdForAuth.mockResolvedValue(authUser);
      passwordHasher.verify.mockResolvedValue(true);
      passwordHasher.hash.mockResolvedValue("new-hash");
      usersService.updateUserPasswordHash.mockResolvedValue(undefined);

      await service.changePassword("user-1", "current", "new password");

      expect(usersService.updateUserPasswordHash).toHaveBeenCalledWith("user-1", "new-hash");
    });
  });
});
