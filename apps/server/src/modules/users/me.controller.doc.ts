import { applyDecorators } from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function GetMeDoc() {
  return applyDecorators(
    ApiCookieAuth("session"),
    ApiOperation({
      summary: "Get the current user",
      description: "Returns the profile of the user identified by the session cookie.",
    }),
    ApiOkResponse({ schema: responseRef("UserResponse") }),
    ApiUnauthorizedResponse({ description: "Missing or expired session." }),
  );
}
