import { Body, Controller, HttpCode, HttpStatus, Logger, Post, UseGuards } from "@nestjs/common";
import { EmailVerificationService, Public } from "@nestjs/authentication";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";
import {
  INTERNAL_ERROR_CODE,
  sendVerificationEmailSchema,
  verifyEmailSchema,
} from "@ticket-booking/types";
import type { SendVerificationEmailDto, VerifyEmailDto } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { API_TAGS } from "@/core/swagger/api-tags";
import { UsersService } from "../users/users.service";
import {
  PostVerificationSendDoc,
  PostVerificationVerifyDoc,
} from "./email-verification.controller.doc";

@Controller("auth/email-verification")
@ApiTags(API_TAGS.EmailVerification.name)
@UseGuards(ThrottlerGuard)
export class EmailVerificationController {
  private static readonly logger = new Logger(EmailVerificationController.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly emailVerification: EmailVerificationService,
  ) {}

  @Public()
  @Post("send")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  @PostVerificationSendDoc()
  async send(
    @Body({ schema: sendVerificationEmailSchema }) body: SendVerificationEmailDto,
  ): Promise<void> {
    const user = await this.usersService.findByEmail(body.email);

    if (!user || user.emailVerified) return;

    try {
      await this.emailVerification.send({ id: user.id, email: user.email });
    } catch (error) {
      EmailVerificationController.logger.error(
        `Could not send verification email for user ${user.id}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @Public()
  @Post("verify")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 10 } })
  @PostVerificationVerifyDoc()
  async verify(@Body({ schema: verifyEmailSchema }) body: VerifyEmailDto): Promise<void> {
    const result = await this.emailVerification.verify(body.token);

    if (!result) {
      throw new ProblemException({
        status: 400,
        code: INTERNAL_ERROR_CODE.INVALID_OR_EXPIRED_VERIFICATION_LINK,
        detail: "Invalid or expired verification link.",
      });
    }
  }
}
