import { userEmailSchema, userPasswordSchema, signInSchema } from "@ticket-booking/types";

/**
 * Field validation backed by the shared `@ticket-booking/types` schemas.
 * Messages stay in one place so inline errors and the submit summary agree.
 */

const EMAIL_REQUIRED = "Enter your email address.";
const EMAIL_INVALID = "Enter a valid email address, like name@example.com.";
const PASSWORD_REQUIRED = "Enter your password.";
const NEW_PASSWORD_REQUIRED = "Enter a password.";
const PASSWORD_INVALID = "Use at least 8 characters.";
const CONFIRMATION_REQUIRED = "Confirm your password.";
const CONFIRMATION_INVALID = "Passwords do not match.";

export function validateEmail(value: string): string | null {
  if (!value.trim()) {
    return EMAIL_REQUIRED;
  }

  return userEmailSchema.safeParse(value).success ? null : EMAIL_INVALID;
}

export function validateSignInPassword(value: string): string | null {
  if (!value) {
    return PASSWORD_REQUIRED;
  }

  return signInSchema.shape.password.safeParse(value).success ? null : PASSWORD_REQUIRED;
}

export function validatePassword(value: string): string | null {
  if (!value) {
    return NEW_PASSWORD_REQUIRED;
  }

  return userPasswordSchema.safeParse(value).success ? null : PASSWORD_INVALID;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | null {
  if (!confirmation) {
    return CONFIRMATION_REQUIRED;
  }

  return password === confirmation ? null : CONFIRMATION_INVALID;
}

/** TanStack Form keeps errors as strings or standard-schema issue objects. */
export function firstFieldError(errors: readonly unknown[] | undefined): string | undefined {
  for (const error of errors ?? []) {
    if (typeof error === "string") {
      return error;
    }

    if (
      error &&
      typeof error === "object" &&
      "message" in error &&
      typeof error.message === "string"
    ) {
      return error.message;
    }
  }

  return undefined;
}
