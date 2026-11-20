"use server";

import {
  forgotPasswordSchema,
  signInResponseSchema,
  signInSchema,
  SignUpDto,
  signUpResponseSchema,
  signUpSchema,
} from "@ticket-booking/types";
import { serverApiRequest } from "@/lib/api/server-http";
import type {
  ForgotPasswordActionState,
  SignInActionState,
  SignUpActionState,
} from "@/features/auth/lib/auth-action-state";
import { formString } from "@/lib/form-string";
import { z } from "zod";

type ValidationError = { issues: ReadonlyArray<{ message?: unknown }> };

function firstIssueMessage(error: ValidationError, fallback: string): string {
  const message = error.issues[0]?.message;

  return typeof message === "string" && message.length > 0 ? message : fallback;
}

function requestErrorMessage(error: unknown, fallback: string): string {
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
    const user = await serverApiRequest("/auth/sign-in", {
      method: "POST",
      body: parsed.data,
      schema: signInResponseSchema,
    });

    return { status: "success", message: null, user };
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

    const result = await serverApiRequest("/auth/sign-up", {
      method: "POST",
      body,
      schema: signUpResponseSchema,
    });

    return { status: "success", message: null, email: result.email };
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
    await serverApiRequest("/auth/sign-out", { method: "POST" });
  } catch {
    // Signing out is idempotent. The client clears its local state regardless.
  }
}
