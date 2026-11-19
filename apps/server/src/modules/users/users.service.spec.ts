import { describe, expect, it, vi } from "vitest";
import type { PrismaService } from "@/core/prisma/prisma.service";
import { UsersService } from "./users.service";

const SAFE_SELECT = {
  id: true,
  email: true,
  emailVerified: true,
  name: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

function createService() {
  const user = {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
  };
  const prisma = { user };

  return { service: new UsersService(prisma as unknown as PrismaService), user };
}

describe("UsersService", () => {
  describe("safe reads", () => {
    it("selects only the columns that may leave the server", async () => {
      const { service, user } = createService();

      await service.users({ where: { email: "ada@example.com" } });

      expect(user.findMany).toHaveBeenCalledWith({
        skip: undefined,
        take: undefined,
        cursor: undefined,
        where: { email: "ada@example.com" },
        orderBy: undefined,
        select: SAFE_SELECT,
      });
    });

    it("never selects the password hash for findById", async () => {
      const { service, user } = createService();

      await service.findById("user-1");

      expect(user.findUnique).toHaveBeenCalledWith({
        where: { id: "user-1" },
        select: SAFE_SELECT,
      });
    });

    it("never selects the password hash for findByEmail", async () => {
      const { service, user } = createService();

      await service.findByEmail("ada@example.com");

      expect(user.findUnique).toHaveBeenCalledWith({
        where: { email: "ada@example.com" },
        select: SAFE_SELECT,
      });
    });

    it("returns the safe projection from createUser", async () => {
      const { service, user } = createService();

      await service.createUser({
        email: "ada@example.com",
        passwordHash: "hash",
        name: "Ada",
      });

      expect(user.create).toHaveBeenCalledWith({
        data: {
          email: "ada@example.com",
          passwordHash: "hash",
          name: "Ada",
        },
        select: SAFE_SELECT,
      });
    });

    it("returns the safe projection from updateUser", async () => {
      const { service, user } = createService();

      await service.updateUser({
        where: { id: "user-1" },
        data: { name: "Ada Lovelace" },
      });

      expect(user.update).toHaveBeenCalledWith({
        where: { id: "user-1" },
        data: { name: "Ada Lovelace" },
        select: SAFE_SELECT,
      });
    });
  });

  describe("credential-only reads", () => {
    it("findByIdForAuth includes the password hash", async () => {
      const { service, user } = createService();

      await service.findByIdForAuth("user-1");

      expect(user.findUnique).toHaveBeenCalledWith({ where: { id: "user-1" } });
    });

    it("findByEmailForAuth includes the password hash", async () => {
      const { service, user } = createService();

      await service.findByEmailForAuth("ada@example.com");

      expect(user.findUnique).toHaveBeenCalledWith({ where: { email: "ada@example.com" } });
    });
  });

  it("updateUserPasswordHash writes only the new hash", async () => {
    const { service, user } = createService();

    await service.updateUserPasswordHash("user-1", "new-hash");

    expect(user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { passwordHash: "new-hash" },
    });
  });

  describe("markEmailVerified", () => {
    it("verifies only when the id and the address still match", async () => {
      const { service, user } = createService();
      user.updateMany.mockResolvedValue({ count: 1 });

      await expect(service.markEmailVerified("user-1", "ada@example.com")).resolves.toBe(true);
      expect(user.updateMany).toHaveBeenCalledWith({
        where: { id: "user-1", email: "ada@example.com" },
        data: { emailVerified: true },
      });
    });

    it("returns false when the user is gone or the address changed", async () => {
      const { service, user } = createService();
      user.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.markEmailVerified("user-1", "old@example.com")).resolves.toBe(false);
    });
  });

  it("deleteUser deletes the matching row", async () => {
    const { service, user } = createService();

    await service.deleteUser({ id: "user-1" });

    expect(user.delete).toHaveBeenCalledWith({ where: { id: "user-1" } });
  });
});
