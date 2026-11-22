"use server";

import { cookies } from "next/headers";
import { FetchError } from "ofetch";
import {
  forgotPasswordSchema,
  signInSchema,
  SignUpDto,
  signUpSchema,
  type SignUpResponse,
  type SignInResponse,
  signInResponseSchema,
} from "@ticket-booking/types";
import { applySetCookieFromResponse, serverApiRequest } from "@/lib/api/server-http";
import type {
  ForgotPasswordActionState,
  SignInActionState,
  SignUpActionState,
} from "@/features/auth/lib/auth-action-state";
import { formString } from "@/lib/form-string";
import { SESSION_COOKIE_NAME } from "@/lib/session";
import { z } from "zod";

type ValidationError = { issues: ReadonlyArray<{ message?: unknown }> };

function firstIssueMessage(error: ValidationError, fallback: string): string {
  const message = error.issues[0]?.message;

  return typeof message === "string" && message.length > 0 ? message : fallback;
}

function requestErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof FetchError) {
    const data = error.data as { message?: unknown } | undefined;

    if (typeof data?.message === "string" && data.message.length > 0) {
      return data.message;
    }
  }

  return error instanceof Error && error.message.length > 0 ? error.message : fallback;
}

export async function signInAction(
  _previousState: SignInActionState,
  formData: FormData,
): Promise<SignInActionState> {
  const parsed = signInSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });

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
      return { status: "error", message: "Unexpected response format from server." };
    }

    return { status: "success", message: null, user: parsedBody.data };
  } catch (error) {
    return { status: "error", message: requestErrorMessage(error, "Unable to sign in.") };
  }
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
      return { status: "error", message: "Unexpected response format from server." };
    }

    return { status: "success", message: null, email: registeredEmail };
  } catch (error) {
    return {
      status: "error",
      message: requestErrorMessage(error, "Unable to create the account."),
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
    return {
      status: "error",
      message: requestErrorMessage(error, "Unable to send the reset link."),
    };
  }
}

export async function signOutAction(): Promise<void> {
  try {
    const res = await serverApiRequest.raw("/auth/sign-out", { method: "POST" });

    await applySetCookieFromResponse(res);
  } catch {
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
}
