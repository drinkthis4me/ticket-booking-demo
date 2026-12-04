import { Injectable, Logger } from "@nestjs/common";
import { PasswordHasher } from "@nestjs/authentication";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { Prisma } from "@/generated/prisma/client";
import type { SafeUser } from "../users/user.types";
import { UsersService } from "../users/users.service";

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

@Injectable()
export class CredentialsService {
  private static readonly logger = new Logger(CredentialsService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  /**
   * Registers a new account, or resolves `null` when the address is already
   * taken. `null` is deliberately the same whether the address exists or a
   * concurrent sign-up won the insert: the caller must not reveal which.
   */
  async register(email: string, password: string): Promise<SafeUser | null> {
    // Hash before the lookup so a taken address costs about the same as a
    // free one, instead of answering "taken" before the expensive work.
    const passwordHash = await this.passwordHasher.hash(password);

    if (await this.usersService.findByEmail(email)) {
      return null;
    }

    try {
      return await this.usersService.createUser({
        email,
        passwordHash,
      });
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return null;
      }
      throw error;
    }
  }

  async verify(email: string, password: string): Promise<SafeUser | null> {
    const foundUser = await this.usersService.findByEmailForAuth(email);

    // A missing user still pays for a dummy hash, so timing does not reveal
    // which addresses have accounts.
    const valid = await this.passwordHasher.verify(password, foundUser?.passwordHash);
    if (!valid || !foundUser?.passwordHash) {
      return null;
    }

    // The cost settings changed since this hash was stored: upgrade it now,
    // while we have the plaintext. A failure here must not block the sign-in.
    if (this.passwordHasher.needsRehash(foundUser.passwordHash)) {
      try {
        await this.usersService.updateUserPasswordHash(
          foundUser.id,
          await this.passwordHasher.hash(password),
        );
      } catch (error) {
        CredentialsService.logger.warn(
          `Could not rehash the password of user ${foundUser.id}: ${errorMessage(error)}`,
        );
      }
    }

    return {
      id: foundUser.id,
      email: foundUser.email,
      emailVerified: foundUser.emailVerified,
      name: foundUser.name,
      role: foundUser.role,
      createdAt: foundUser.createdAt,
      updatedAt: foundUser.updatedAt,
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.usersService.findByIdForAuth(userId);
    const valid = await this.passwordHasher.verify(currentPassword, user?.passwordHash);

    if (!user || !valid) {
      throw new ProblemException({
        status: 401,
        code: INTERNAL_ERROR_CODE.INVALID_CURRENT_PASSWORD,
        detail: "Current password is incorrect.",
      });
    }

    await this.usersService.updateUserPasswordHash(
      user.id,
      await this.passwordHasher.hash(newPassword),
    );
  }
}
