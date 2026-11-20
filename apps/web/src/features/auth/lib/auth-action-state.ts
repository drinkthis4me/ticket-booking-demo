import type { SignInResponse } from "@ticket-booking/types";

/**
 * State returned by the auth Server Actions. Each form uses one of these with
 * `useActionState`; the server owns the request, the client only reacts to the
 * result for local store updates, redirects, and confirmation UI.
 */

export type SignInActionState =
  | { status: "idle"; message: null }
  | { status: "error"; message: string }
  | { status: "success"; message: null; user: SignInResponse };

export type SignUpActionState =
  | { status: "idle"; message: null }
  | { status: "error"; message: string }
  | { status: "success"; message: null; email: string };

export type ForgotPasswordActionState =
  | { status: "idle"; message: null }
  | { status: "error"; message: string }
  | { status: "success"; message: null; email: string };

export type SignInAction = (
  previousState: SignInActionState,
  formData: FormData,
) => Promise<SignInActionState>;

export type SignUpAction = (
  previousState: SignUpActionState,
  formData: FormData,
) => Promise<SignUpActionState>;

export type ForgotPasswordAction = (
  previousState: ForgotPasswordActionState,
  formData: FormData,
) => Promise<ForgotPasswordActionState>;

export const initialSignInActionState: SignInActionState = { status: "idle", message: null };
export const initialSignUpActionState: SignUpActionState = { status: "idle", message: null };
export const initialForgotPasswordActionState: ForgotPasswordActionState = {
  status: "idle",
  message: null,
};
