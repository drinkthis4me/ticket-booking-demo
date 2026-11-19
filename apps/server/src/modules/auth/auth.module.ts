import { Module } from "@nestjs/common";
import { AppConfigService } from "@/core/config";
import { UsersModule } from "../users/users.module";
import { SessionAuth } from "./session-auth.provider";
import {
  AUTH_LINK_DELIVERY,
  DevConsoleAuthLinkDelivery,
  type AuthLinkDelivery,
} from "./auth-link-delivery";
import { AuthController } from "./auth.controller";
import { CredentialsService } from "./credentials.service";
import { EmailVerificationAccountHandler } from "./email-verification.handler";
import { EmailVerificationController } from "./email-verification.controller";
import { RedisEmailTokenStore } from "./email-token.store";
import { PasswordResetAccountHandler } from "./password-reset.handler";
import { PasswordResetController } from "./password-reset.controller";
import { RedisSessionStore } from "./redis-session.store";
import { SessionsController } from "./sessions.controller";

@Module({
  imports: [UsersModule],
  controllers: [
    AuthController,
    SessionsController,
    PasswordResetController,
    EmailVerificationController,
  ],
  providers: [
    SessionAuth,
    CredentialsService,
    RedisSessionStore,
    RedisEmailTokenStore,
    PasswordResetAccountHandler,
    EmailVerificationAccountHandler,
    {
      provide: AUTH_LINK_DELIVERY,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService): AuthLinkDelivery => {
        // There is no mailer in this demo. Refuse to boot with a delivery
        // channel that would print one-time tokens to a production log.
        if (config.isProduction) {
          throw new Error(
            "One-time auth link delivery is not configured; add a mail provider before running in production.",
          );
        }
        return new DevConsoleAuthLinkDelivery();
      },
    },
  ],
})
export class AuthModule {}
