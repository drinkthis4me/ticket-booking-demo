import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Patch,
  Post,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  CurrentSession,
  CurrentUser,
  EmailVerificationService,
  Public,
  SessionService,
  SignInService,
  type SessionRecord,
} from "@nestjs/authentication";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";
import { changePasswordSchema, signInSchema, signUpSchema } from "@ticket-booking/types";
import type { ChangePasswordDto, SignInDto, SignUpDto } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import { PatchChangePasswordDoc, PostSignInDoc, PostSignUpDoc } from "./auth.controller.doc";
import { CredentialsService } from "./credentials.service";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

@Controller("auth")
@ApiTags(API_TAGS.Authentication.name)
@UseGuards(ThrottlerGuard)
export class AuthController {
  private static readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly signInService: SignInService,
    private readonly sessionService: SessionService,
    private readonly emailVerification: EmailVerificationService,
  ) {}

  @Public()
  @Post("sign-up")
  @HttpCode(HttpStatus.OK)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  @PostSignUpDoc()
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const user = await this.credentialsService.register(body.email, body.password);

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

      // A fresh account needs its address verified. A delivery failure must
      // not fail the sign-up: the user can ask for another link later.
      try {
        await this.emailVerification.send({ id: user.id, email: user.email });
      } catch (error) {
        AuthController.logger.error(
          `Could not send a verification link to user ${user.id}: ${errorMessage(error)}`,
        );
      }
    }

    // Same status and body whether the address was free or already taken:
    // a distinct response would tell anyone which emails have accounts.
    return {
      email: body.email,
    };
  }

  @Public()
  @Post("sign-in")
  @HttpCode(HttpStatus.OK)
  @Throttle({ authIp: { limit: 10 }, authAccount: { limit: 10 } })
  @PostSignInDoc()
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentialsService.verify(body.email, body.password);

    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const { session } = await this.signInService.signIn(user.id, { method: "password" });

    return {
      mfaRequired: session.mfa === "pending",
      ...user,
    };
  }

  @Patch("password")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 10 }, authAccount: { limit: 10 } })
  @PatchChangePasswordDoc()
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
