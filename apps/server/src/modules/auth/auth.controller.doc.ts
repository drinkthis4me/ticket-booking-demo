import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { changePasswordSchema, signInSchema, signUpSchema } from "@ticket-booking/types";
import { responseRef } from "@/core/swagger/response-schemas";
import { zodToOpenApi } from "@/core/swagger/zod-to-openapi";

export function PostSignUpDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Register an account",
      description:
        "For a new address, creates the account, starts a session (the cookie is set in the response), and emails a verification link. Already-registered addresses get the same 200 response so the endpoint cannot be used to enumerate users.",
    }),
    ApiBody({ schema: zodToOpenApi(signUpSchema) }),
    ApiOkResponse({
      description: "The submitted address. Does not reveal whether the account already existed.",
      schema: responseRef("SignUpResponse"),
    }),
    ApiBadRequestResponse({ description: "The email or password failed validation." }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}

export function PostSignInDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Sign in with email and password",
      description:
        "Verifies the credentials and starts a session. The session cookie is set in the response; `mfaRequired` indicates a pending second factor.",
    }),
    ApiBody({ schema: zodToOpenApi(signInSchema) }),
    ApiOkResponse({ description: "Credentials accepted.", schema: responseRef("SignInResponse") }),
    ApiBadRequestResponse({ description: "The email or password failed validation." }),
    ApiUnauthorizedResponse({ description: "Invalid email or password." }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}

export function PatchChangePasswordDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "Change the signed-in user's password",
      description:
        "Requires an authenticated session. On success every other session is revoked and the current session id is rotated.",
    }),
    ApiBody({ schema: zodToOpenApi(changePasswordSchema) }),
    ApiNoContentResponse({
      description: "Password changed; other sessions were revoked and this session was rotated.",
    }),
    ApiBadRequestResponse({ description: "The passwords failed validation." }),
    ApiUnauthorizedResponse({ description: "Missing session or incorrect current password." }),
    ApiTooManyRequestsResponse({ description: "Too many attempts; try again later." }),
  );
}
