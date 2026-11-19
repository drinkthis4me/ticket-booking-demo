import { Inject, Injectable } from "@nestjs/common";
import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  type EmailVerificationLink,
} from "@nestjs/authentication";
import { UsersService } from "../users/users.service";
import { AUTH_LINK_DELIVERY, type AuthLinkDelivery } from "./auth-link-delivery";

/**
 * The app side of the library's email verification feature: writes the
 * verified flag and hands links to the configured delivery channel. Token
 * generation and single-use expiry stay in the library.
 */
@Injectable()
export class EmailVerificationAccountHandler extends EmailVerificationHandler {
  constructor(
    private readonly users: UsersService,
    @Inject(AUTH_LINK_DELIVERY) private readonly delivery: AuthLinkDelivery,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler("emailVerification", this);
  }

  async send(link: EmailVerificationLink): Promise<void> {
    await this.delivery.deliverEmailVerification(link);
  }

  markVerified(userId: string, email: string): Promise<boolean> {
    return this.users.markEmailVerified(userId, email);
  }
}
