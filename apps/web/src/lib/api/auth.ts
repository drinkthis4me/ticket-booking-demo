import {
  signInResponseSchema,
  signUpResponseSchema,
  type ForgotPasswordDto,
  type SignInDto,
  type SignInResponse,
  type SignUpDto,
  type SignUpResponse,
} from "@ticket-booking/types";

import { apiRequest } from "./http";

/** Auth endpoints used by the consumer app. All paths are relative to `/api/v1`. */
export const authApi = {
  signIn(body: SignInDto): Promise<SignInResponse> {
    return apiRequest("/auth/sign-in", { method: "POST", body, schema: signInResponseSchema });
  },

  signUp(body: SignUpDto): Promise<SignUpResponse> {
    return apiRequest("/auth/sign-up", { method: "POST", body, schema: signUpResponseSchema });
  },

  requestPasswordReset(body: ForgotPasswordDto): Promise<void> {
    return apiRequest("/auth/password-reset/request", { method: "POST", body });
  },

  signOut(): Promise<void> {
    return apiRequest("/auth/sign-out", { method: "POST" });
  },
};
