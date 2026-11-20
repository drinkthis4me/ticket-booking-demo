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
import { ApiTags } from "@nestjs/swagger";
import { verifyEmailSchema } from "@ticket-booking/types";
import type { VerifyEmailDto } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import {
  PostVerificationSendDoc,
  PostVerificationVerifyDoc,
} from "./email-verification.controller.doc";

@Controller("auth/email-verification")
@ApiTags(API_TAGS.EmailVerification.name)
@UseGuards(ThrottlerGuard)
export class EmailVerificationController {
  constructor(private readonly emailVerification: EmailVerificationService) {}

  @Post("send")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  @PostVerificationSendDoc()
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
  @PostVerificationVerifyDoc()
  async verify(@Body({ schema: verifyEmailSchema }) body: VerifyEmailDto): Promise<void> {
    const result = await this.emailVerification.verify(body.token);

    if (!result) {
      throw new BadRequestException("Invalid or expired verification link");
    }
  }
}
