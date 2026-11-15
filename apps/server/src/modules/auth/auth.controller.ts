import {
  Body,
  Controller,
  HttpCode,
  Logger,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  CurrentSession,
  CurrentUser,
  Public,
  SessionService,
  SignInService,
  type SessionRecord,
} from "@nestjs/authentication";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { changePasswordSchema, signInSchema, signUpSchema } from "@ticket-booking/types";
import type { ChangePasswordDto, SignInDto, SignUpDto } from "@ticket-booking/types";
import { CredentialsService } from "./credentials.service";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

@Controller("auth")
@UseGuards(ThrottlerGuard)
export class AuthController {
  private static readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly signInService: SignInService,
    private readonly sessionService: SessionService,
  ) {}

  @Public()
  @Post("sign-up")
  @HttpCode(200)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const user = await this.credentialsService.register(body.email, body.password, body.name);

    if (user) {
      try {
        await this.signInService.signIn(user.id, { method: "password" });
      } catch (error) {
        // The account exists now. Failing the request would make the client
        // retry and land on the "address already taken" path, so log it and
        // let them sign in instead.
        AuthController.logger.error(
          `Could not sign in user ${user.id} after sign-up: ${errorMessage(error)}`,
        );
      }
    }

    // Same status and body whether the address was free or already taken:
    // a distinct response would tell anyone which emails have accounts.
    return { email: body.email, name: body.name };
  }

  @Public()
  @Post("sign-in")
  @HttpCode(200)
  @Throttle({ authIp: { limit: 10 }, authAccount: { limit: 10 } })
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentialsService.verify(body.email, body.password);

    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    await this.signInService.signIn(user.id, { method: "password" });

    return {
      email: user.email,
      name: user.name,
    };
  }

  @Patch("password")
  @HttpCode(204)
  @Throttle({ authIp: { limit: 10 }, authAccount: { limit: 10 } })
  async changePassword(
    @CurrentUser("id") userId: string,
    @CurrentSession() current: SessionRecord,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordDto,
  ) {
    await this.credentialsService.changePassword(userId, body.currentPassword, body.newPassword);

    // A password change is a privilege change: sign out every other device,
    // then give this browser a fresh session id.
    await this.sessionService.revokeAll(userId, { except: current.id });
    await this.signInService.rotateSession();
  }
}
