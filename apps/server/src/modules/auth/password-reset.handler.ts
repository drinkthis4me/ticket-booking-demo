import { Inject, Injectable } from "@nestjs/common";
import {
  AuthenticationRegistry,
  PasswordResetHandler,
  type PasswordResetAccount,
  type PasswordResetLink,
} from "@nestjs/authentication";
import { UsersService } from "../users/users.service";
import { AUTH_LINK_DELIVERY, type AuthLinkDelivery } from "./auth-link-delivery";

/**
 * The app side of the library's password reset feature: it reads accounts,
 * writes new hashes and hands links to the configured delivery channel.
 * Token generation, expiry and session revocation stay in the library.
 */
@Injectable()
export class PasswordResetAccountHandler extends PasswordResetHandler {
  constructor(
    private readonly users: UsersService,
    @Inject(AUTH_LINK_DELIVERY) private readonly delivery: AuthLinkDelivery,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler("passwordReset", this);
  }

  findUser(email: string): Promise<PasswordResetAccount | null> {
    return this.users.findByEmailForAuth(email);
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.users.updateUserPasswordHash(userId, passwordHash);
  }

  async send(link: PasswordResetLink): Promise<void> {
    await this.delivery.deliverPasswordReset(link);
  }
}
