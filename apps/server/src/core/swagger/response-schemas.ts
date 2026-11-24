import {
  eventCatalogSchema,
  eventDetailSchema,
  eventListResponseSchema,
  sessionResponseSchema,
  signInResponseSchema,
  signUpResponseSchema,
  userResponseSchema,
} from "@ticket-booking/types";
import { zodToOpenApi } from "./zod-to-openapi";

/** OpenAPI components generated from the shared response contracts. */
export const responseSchemaComponents = {
  UserResponse: zodToOpenApi(userResponseSchema),
  SignUpResponse: zodToOpenApi(signUpResponseSchema),
  SignInResponse: zodToOpenApi(signInResponseSchema),
  SessionResponse: zodToOpenApi(sessionResponseSchema),
  EventCatalog: zodToOpenApi(eventCatalogSchema),
  EventList: zodToOpenApi(eventListResponseSchema),
  EventDetail: zodToOpenApi(eventDetailSchema),
};

export type ResponseSchemaName = keyof typeof responseSchemaComponents;

export function responseRef(name: ResponseSchemaName) {
  return { $ref: `#/components/schemas/${name}` };
}
