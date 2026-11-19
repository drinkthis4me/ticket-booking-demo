import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser, EmailVerificationService, Public } from "@nestjs/authentication";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { verifyEmailSchema } from "@ticket-booking/types";
import type { VerifyEmailDto } from "@ticket-booking/types";

@Controller("auth/email-verification")
@UseGuards(ThrottlerGuard)
export class EmailVerificationController {
  constructor(private readonly emailVerification: EmailVerificationService) {}

  @Post("send")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  async send(
    @CurrentUser("id") userId: string,
    @CurrentUser("email") email: string,
  ): Promise<void> {
    // The address comes from the session's user, never from the request body.
    await this.emailVerification.send({ id: userId, email });
  }

  @Public()
  @Post("verify")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 10 } })
  async verify(@Body({ schema: verifyEmailSchema }) body: VerifyEmailDto): Promise<void> {
    const result = await this.emailVerification.verify(body.token);

    if (!result) {
      throw new BadRequestException("Invalid or expired verification link");
    }
  }
}
