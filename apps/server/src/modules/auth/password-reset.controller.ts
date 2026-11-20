import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import { Public, PasswordResetService } from "@nestjs/authentication";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { ApiTags } from "@nestjs/swagger";
import { forgotPasswordSchema, resetPasswordSchema } from "@ticket-booking/types";
import type { ForgotPasswordDto, ResetPasswordDto } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import {
  PostPasswordResetConfirmDoc,
  PostPasswordResetRequestDoc,
} from "./password-reset.controller.doc";

@Controller("auth/password-reset")
@ApiTags(API_TAGS.PasswordReset.name)
@UseGuards(ThrottlerGuard)
export class PasswordResetController {
  constructor(private readonly passwordReset: PasswordResetService) {}

  @Public()
  @Post("request")
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ authIp: { limit: 5 }, authAccount: { limit: 5 } })
  @PostPasswordResetRequestDoc()
  request(@Body({ schema: forgotPasswordSchema }) body: ForgotPasswordDto): void {
    // The service answers before looking the account up and does the rest in
    // the background, so this response cannot reveal a registered address.
    this.passwordReset.request(body.email);
  }

  @Public()
  @Post("confirm")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ authIp: { limit: 10 } })
  @PostPasswordResetConfirmDoc()
  async confirm(@Body({ schema: resetPasswordSchema }) body: ResetPasswordDto): Promise<void> {
    const result = await this.passwordReset.reset(body.token, body.newPassword);

    if (!result) {
      throw new BadRequestException("Invalid or expired reset link");
    }
  }
}
