import "server-only";
import { ofetch } from "ofetch";
import { apiBaseUrl } from "./api-base-url";

/**
 * Public, anonymous client for the curated catalog. It intentionally has no
 * request hooks: no cookies, headers, or other request-time reads are allowed
 * to take part in the cached homepage catalog.
 */
export const catalogRequest = ofetch.create({
  baseURL: apiBaseUrl(),
  headers: {
    Accept: "application/json",
  },
  credentials: "omit",
});
