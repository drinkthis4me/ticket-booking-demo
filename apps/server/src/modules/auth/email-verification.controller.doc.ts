import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { verifyEmailSchema } from "@ticket-booking/types";
import { zodToOpenApi } from "@/core/swagger/zod-to-openapi";

export function PostVerificationSendDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "Resend the verification email",
      description:
        "Sends a new verification link to the address on the signed-in user's session. The recipient cannot be supplied in the request.",
    }),
    ApiNoContentResponse({
      description: "A verification link was sent (or the address is already verified).",
    }),
    ApiUnauthorizedResponse({ description: "Missing or expired session." }),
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
