import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiNoContentResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { sendVerificationEmailSchema, verifyEmailSchema } from "@ticket-booking/types";
import { zodToOpenApi } from "@/core/swagger/zod-to-openapi";

export function PostVerificationSendDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Resend the verification email",
      description:
        "Sends a new verification link to the given address when an unverified account exists. The response is the same for unknown and already-verified addresses so accounts cannot be enumerated. No session is required.",
    }),
    ApiBody({ schema: zodToOpenApi(sendVerificationEmailSchema) }),
    ApiNoContentResponse({
      description: "A verification link was sent (or the address is unknown or already verified).",
    }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}

export function PostVerificationVerifyDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Verify an email address",
      description: "Confirms the token from the verification email. No session is required.",
    }),
    ApiBody({ schema: zodToOpenApi(verifyEmailSchema) }),
    ApiNoContentResponse({ description: "The address was verified." }),
    ApiBadRequestResponse({ description: "The token is invalid or expired." }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}
