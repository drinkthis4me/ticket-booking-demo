import { applyDecorators } from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function GetSessionsDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "List this user's sessions",
      description: "Returns the sessions belonging to the signed-in user, marking the current one.",
    }),
    ApiOkResponse({ schema: { type: "array", items: responseRef("SessionResponse") } }),
    ApiUnauthorizedResponse({ description: "Missing or expired session." }),
  );
}

export function DeleteSessionDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "Revoke one session",
      description: "Ends the given session if it belongs to the signed-in user.",
    }),
    ApiParam({ name: "id", description: "Session id from `GET /auth/sessions`." }),
    ApiNoContentResponse({ description: "The session was revoked." }),
    ApiUnauthorizedResponse({ description: "Missing or expired session." }),
    ApiNotFoundResponse({ description: "No such session for this user." }),
  );
}

export function PostSignOutDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Sign out of this browser",
      description:
        "Ends the current session and clears its cookie. Also works for a session awaiting a second factor, and is idempotent when already signed out.",
    }),
    ApiNoContentResponse({ description: "Signed out (or no session was present)." }),
  );
}

export function PostSignOutEverywhereDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "Sign out of all sessions",
      description:
        "Revokes every session belonging to the signed-in user, including the current one.",
    }),
    ApiNoContentResponse({ description: "All sessions were revoked." }),
    ApiUnauthorizedResponse({ description: "Missing or expired session." }),
  );
}
