import { Injectable, Logger } from "@nestjs/common";
import type { EmailVerificationLink, PasswordResetLink } from "@nestjs/authentication";

/** Injection token for the out-of-band channel that carries one-time links. */
export const AUTH_LINK_DELIVERY = Symbol("AUTH_LINK_DELIVERY");

export interface AuthLinkDelivery {
  deliverPasswordReset(link: PasswordResetLink): Promise<void>;
  deliverEmailVerification(link: EmailVerificationLink): Promise<void>;
}

/**
 * Demo-only delivery: prints links to the server console so both flows can be
 * tried without a mail server. The URLs contain one-time tokens, so this
 * implementation must never be selected in production.
 */
@Injectable()
export class DevConsoleAuthLinkDelivery implements AuthLinkDelivery {
  private static readonly logger = new Logger(DevConsoleAuthLinkDelivery.name);

  async deliverPasswordReset(link: PasswordResetLink): Promise<void> {
    this.log("Password reset", link);
  }

  async deliverEmailVerification(link: EmailVerificationLink): Promise<void> {
    this.log("Email verification", link);
  }

  private log(label: string, link: { email: string; url: string; expiresAt: Date }): void {
    DevConsoleAuthLinkDelivery.logger.warn(
      `[dev] ${label} link for ${link.email}: ${link.url} (expires ${link.expiresAt.toISOString()})`,
    );
  }
}
