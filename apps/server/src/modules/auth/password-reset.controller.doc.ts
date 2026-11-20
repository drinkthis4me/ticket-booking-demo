import { applyDecorators } from "@nestjs/common";
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiNoContentResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { forgotPasswordSchema, resetPasswordSchema } from "@ticket-booking/types";
import { zodToOpenApi } from "@/core/swagger/zod-to-openapi";

export function PostPasswordResetRequestDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Request a password reset link",
      description:
        "Always returns 202, whether or not the address has an account, so this endpoint cannot be used to enumerate users. A known address receives a reset email in the background.",
    }),
    ApiBody({ schema: zodToOpenApi(forgotPasswordSchema) }),
    ApiAcceptedResponse({
      description: "Request accepted. No information about the account is returned.",
    }),
    ApiBadRequestResponse({ description: "The email failed validation." }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}

export function PostPasswordResetConfirmDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Set a new password with a reset token",
      description: "Consumes the token from the reset email and sets the account's new password.",
    }),
    ApiBody({ schema: zodToOpenApi(resetPasswordSchema) }),
    ApiNoContentResponse({ description: "The password was changed." }),
    ApiBadRequestResponse({
      description: "The token is invalid or expired, or the password failed validation.",
    }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}
