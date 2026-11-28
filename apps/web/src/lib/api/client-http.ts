"use client";

import { ofetch } from "ofetch";
import { apiBaseUrl } from "./api-base-url";

/**
 * Same-origin API client for the NestJS server.
 *
 * Next.js rewrites `/api/*` to `API_URL`, so browser calls stay on the web
 * origin. That keeps the session cookie and the server's
 * cross-origin checks working without exposing `API_URL` to the client.
 *
 * WARNING: For client use only. Server-to-server request must use `serverApiRequest` (See `apps\web\src\lib\api\server-http.ts`)
 */
export const clientApiRequest = ofetch.create({
  baseURL: apiBaseUrl(),
  headers: {
    Accept: "application/json",
  },
  credentials: "include",
});
