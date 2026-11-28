import "server-only";
import { ofetch } from "ofetch";
import { apiBaseUrl } from "./api-base-url";

/**
 * Public, anonymous client.
 * It intentionally has no request hooks: no cookies, headers, or other request-time reads.
 */
export const apiRequest = ofetch.create({
  baseURL: apiBaseUrl(),
  headers: {
    Accept: "application/json",
  },
  credentials: "omit",
});
