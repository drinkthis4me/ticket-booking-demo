"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { FetchError } from "ofetch";
import {
  forgotPasswordSchema,
  INTERNAL_ERROR_CODE,
  signInSchema,
  SignUpDto,
  signUpSchema,
  type SignUpResponse,
  type SignInResponse,
  signInResponseSchema,
} from "@ticket-booking/types";
import { applySetCookieFromResponse, serverApiRequest } from "@/lib/api/server-http";
import { getProblemDetails } from "@/lib/api/problem";
import type {
  ForgotPasswordActionState,
  SignInActionState,
  SignUpActionState,
} from "@/features/auth/lib/auth-action-state";
import { formString } from "@/lib/form-string";
import { routes, safeCallbackPath } from "@/lib/routes";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { z } from "zod";

type ValidationError = { issues: ReadonlyArray<{ message?: unknown }> };

function firstIssueMessage(error: ValidationError, fallback: string): string {
  const message = error.issues[0]?.message;

  return typeof message === "string" && message.length > 0 ? message : fallback;
}

type AuthAction = "sign-in" | "sign-up" | "forgot-password";

interface AuthErrorCopy {
  invalidInput: string;
  forbidden: string;
  rateLimited: string;
  otherClient: string;
  server: string;
  fallback: string;
}

const AUTH_ERROR_COPY: Record<AuthAction, AuthErrorCopy> = {
  "sign-in": {
    invalidInput: "Invalid email or password. Please check your details and try again.",
    forbidden: "Your account doesn't have permission to sign in right now.",
    rateLimited: "Too many sign-in attempts. Please wait a moment and try again.",
    otherClient: "We couldn't sign you in with the details provided.",
    server: "Our sign-in service is having trouble right now. Please try again in a few minutes.",
    fallback: "Unable to sign in right now. Please try again.",
  },
  "sign-up": {
    invalidInput: "Please check your registration details and try again.",
    forbidden: "Account registration isn't available for this request right now.",
    rateLimited: "Too many sign-up attempts. Please wait a moment and try again.",
    otherClient: "We couldn't create your account with the details provided.",
    server:
      "Our registration service is having trouble right now. Please try again in a few minutes.",
    fallback: "Unable to create your account right now. Please try again.",
  },
  "forgot-password": {
    invalidInput: "Please enter a valid email address and try again.",
    forbidden: "Password reset isn't available for this account right now.",
    rateLimited: "Too many reset requests. Please wait a moment and try again.",
    otherClient: "We couldn't process your password reset request.",
    server:
      "Our password reset service is having trouble right now. Please try again in a few minutes.",
    fallback: "Unable to send a reset link right now. Please try again.",
  },
};

function authErrorMessage(statusCode: number, action: AuthAction): string {
  const copy = AUTH_ERROR_COPY[action];

  switch (statusCode) {
    case 400:
    case 401:
      return copy.invalidInput;
    case 403:
      return copy.forbidden;
    case 429:
      return copy.rateLimited;
    default:
      if (statusCode >= 400 && statusCode < 500) {
        return copy.otherClient;
      }
      if (statusCode >= 500) {
        return copy.server;
      }
      return copy.fallback;
  }
}

function requestErrorMessage(error: unknown, action: AuthAction, fallback?: string) {
  const resolvedFallback = fallback ?? AUTH_ERROR_COPY[action].fallback;

  if (!(error instanceof FetchError)) {
    return resolvedFallback;
  }

  const problem = getProblemDetails(error);
  const status = problem?.status ?? error.statusCode ?? error.status;
  const code = problem?.code;

  if (status === undefined) {
    return "Couldn't reach the server. Please check your internet connection and try again.";
  }

  // Prefer machine-readable problem codes when they clarify the failure.
  if (code === INTERNAL_ERROR_CODE.INVALID_CREDENTIALS) {
    return AUTH_ERROR_COPY[action].invalidInput;
  }
  if (code === INTERNAL_ERROR_CODE.INVALID_CURRENT_PASSWORD) {
    return "The current password is incorrect.";
  }
  if (code === INTERNAL_ERROR_CODE.TOO_MANY_REQUESTS) {
    return AUTH_ERROR_COPY[action].rateLimited;
  }
  if (code === INTERNAL_ERROR_CODE.VALIDATION_FAILED) {
    return AUTH_ERROR_COPY[action].invalidInput;
  }

  return authErrorMessage(status, action);
}

export async function signInAction(
  _previousState: SignInActionState,
  formData: FormData,
): Promise<SignInActionState> {
  const parsed = signInSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });
  const callbackUrl = safeCallbackPath(formString(formData, "callbackUrl"));

  if (!parsed.success) {
    return { status: "error", message: firstIssueMessage(parsed.error, "Check your details.") };
  }

  try {
    const res = await serverApiRequest.raw<SignInResponse>("/auth/sign-in", {
      method: "POST",
      body: parsed.data,
    });

    await applySetCookieFromResponse(res);

    const parsedBody = signInResponseSchema.safeParse(res._data);

    if (!parsedBody.success) {
      return {
        status: "error",
        message: "We received an unexpected response format from server. Please try again.",
      };
    }
  } catch (error) {
    console.error("[signInAction]", error);

    return {
      status: "error",
      message: requestErrorMessage(error, "sign-in"),
    };
  }

  // `redirect` throws, so it must stay outside the try/catch. The cookie has
  // already been applied; the destination's RSC payload confirms the session
  // through /me and seeds the client store.
  redirect(callbackUrl ?? routes.home, RedirectType.push);
}

const signUpSchemaWithConfirmation = z
  .object({
    ...signUpSchema.shape,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export async function signUpAction(
  _previousState: SignUpActionState,
  formData: FormData,
): Promise<SignUpActionState> {
  const parsed = signUpSchemaWithConfirmation.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return { status: "error", message: firstIssueMessage(parsed.error, "Check your details.") };
  }

  try {
    const body: SignUpDto = {
      email: parsed.data.email,
      password: parsed.data.password,
    };

    const res = await serverApiRequest.raw<SignUpResponse>("/auth/sign-up", {
      method: "POST",
      body,
    });

    const registeredEmail = res._data?.email;

    if (!registeredEmail) {
      return {
        status: "error",
        message: "We received an unexpected response format from server. Please try again.",
      };
    }

    return { status: "success", message: null, email: registeredEmail };
  } catch (error) {
    console.error("[signUpAction]", error);

    return {
      status: "error",
      message: requestErrorMessage(error, "sign-up"),
    };
  }
}

export async function forgotPasswordAction(
  _previousState: ForgotPasswordActionState,
  formData: FormData,
): Promise<ForgotPasswordActionState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formString(formData, "email") });

  if (!parsed.success) {
    return {
      status: "error",
      message: firstIssueMessage(parsed.error, "Check your email address."),
    };
  }

  try {
    await serverApiRequest("/auth/password-reset/request", {
      method: "POST",
      body: parsed.data,
    });

    return { status: "success", message: null, email: parsed.data.email };
  } catch (error) {
    console.error("[forgotPasswordAction] ", error);

    return {
      status: "error",
      message: requestErrorMessage(error, "forgot-password"),
    };
  }
}

export async function signOutAction(): Promise<void> {
  try {
    const res = await serverApiRequest.raw("/auth/sign-out", { method: "POST" });

    await applySetCookieFromResponse(res);
  } catch (error) {
    console.error("[signOutAction] ", error);
    // Signing out is idempotent. The client clears its local state regardless.
  } finally {
    // Always remove the local session cookie. A stale or failed API sign-out
    // must not leave session cookie behind, otherwise the DAL treats it as stale and
    // the proxy/clear-session redirect chain can loop.
    const cookieStore = await cookies();
    cookieStore.set({
      name: SESSION_COOKIE_NAME,
      value: "",
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "lax",
      maxAge: 0,
      expires: new Date(0),
    });
  }

  // Replace rather than push so Back never returns to a signed-in page.
  redirect(routes.home, RedirectType.replace);
}
