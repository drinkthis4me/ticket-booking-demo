import { PrismaService } from "@/core/prisma/prisma.service";
import { Injectable } from "@nestjs/common";

import { Prisma, type User } from "@/generated/prisma/client";
import type { SafeUser } from "./user.types";

/** Explicit allowlist: Omit password hash. */
const safeUserSelect = {
  id: true,
  email: true,
  emailVerified: true,
  name: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async users(params: {
    skip?: number;
    take?: number;
    cursor?: Prisma.UserWhereUniqueInput;
    where?: Prisma.UserWhereInput;
    orderBy?: Prisma.UserOrderByWithRelationInput;
  }): Promise<SafeUser[]> {
    const { skip, take, cursor, where, orderBy } = params;
    return this.prisma.user.findMany({
      skip,
      take,
      cursor,
      where,
      orderBy,
      select: safeUserSelect,
    });
  }

  async user(where: Prisma.UserWhereUniqueInput): Promise<SafeUser | null> {
    return this.prisma.user.findUnique({ where, select: safeUserSelect });
  }

  async findById(id: string): Promise<SafeUser | null> {
    return this.user({ id });
  }

  async findByEmail(email: string): Promise<SafeUser | null> {
    return this.user({ email });
  }

  /** For credential checks only: the only reads that include the password hash. */
  async findByIdForAuth(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  /** For credential checks only: the only reads that include the password hash. */
  async findByEmailForAuth(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async createUser(data: Prisma.UserCreateInput): Promise<SafeUser> {
    return this.prisma.user.create({
      data,
      select: safeUserSelect,
    });
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id, email },
      data: { emailVerified: true },
    });

    return result.count > 0;
  }

  async updateUser(params: {
    where: Prisma.UserWhereUniqueInput;
    data: Prisma.UserUpdateInput;
  }): Promise<SafeUser> {
    const { where, data } = params;
    return this.prisma.user.update({ data, where, select: safeUserSelect });
  }

  async updateUserPasswordHash(id: string, newPasswordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: newPasswordHash },
    });
  }

  async deleteUser(where: Prisma.UserWhereUniqueInput): Promise<void> {
    await this.prisma.user.delete({ where });
  }
}
