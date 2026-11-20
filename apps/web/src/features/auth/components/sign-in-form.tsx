"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form-nextjs";
import { Button } from "@ticket-booking/ui/components/button";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";

import { initialSignInActionState, type SignInAction } from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";
import { useAuthStore } from "@/store/auth-store";
import {
  firstFieldError,
  validateEmail,
  validateSignInPassword,
} from "@/features/auth/lib/auth-validation";

import {
  AuthErrorSummary,
  type AuthFieldError,
} from "@/features/auth/components/auth-error-summary";

type SignInFormProps = {
  action: SignInAction;
};

export function SignInForm({ action }: SignInFormProps) {
  const router = useRouter();
  const signIn = useAuthStore((state) => state.signIn);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [actionState, formAction, pending] = useActionState(action, initialSignInActionState);

  useEffect(() => {
    if (actionState.status === "success") {
      signIn(actionState.user);
      router.push(routes.home);
      return;
    }

    if (actionState.status === "error") {
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }, [actionState, router, signIn]);

  function focusSummary() {
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  const form = useForm({
    defaultValues: { email: "", password: "" },
    onSubmitInvalid: focusSummary,
    onSubmit: ({ value }) => {
      // TanStack Form owns field state; the Server Action owns the request.
      const formData = new FormData();

      formData.set("email", value.email);
      formData.set("password", value.password);
      startTransition(() => formAction(formData));
    },
  });

  return (
    <div>
      <form
        action={formAction}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="mt-6"
      >
        <form.Subscribe
          selector={(state) => ({
            emailErrors: state.fieldMeta.email?.errors,
            passwordErrors: state.fieldMeta.password?.errors,
            submissionAttempts: state.submissionAttempts,
          })}
        >
          {(state) => {
            const summaryErrors: AuthFieldError[] = [];

            if (actionState.status === "error") {
              summaryErrors.push({ id: "sign-in-email", message: actionState.message });
            }

            const showSubmitErrors = state.submissionAttempts > 0;
            const emailError = showSubmitErrors ? firstFieldError(state.emailErrors) : undefined;
            const passwordError = showSubmitErrors
              ? firstFieldError(state.passwordErrors)
              : undefined;

            if (emailError) {
              summaryErrors.push({ id: "sign-in-email", message: emailError });
            }

            if (passwordError) {
              summaryErrors.push({ id: "sign-in-password", message: passwordError });
            }

            return (
              <>
                <div className="flex flex-col gap-6">
                  <AuthErrorSummary errors={summaryErrors} summaryRef={summaryRef} />

                  <form.Field
                    name="email"
                    validators={{
                      onBlur: ({ value }) => validateEmail(value) ?? undefined,
                      onSubmit: ({ value }) => validateEmail(value) ?? undefined,
                    }}
                  >
                    {(field) => {
                      const error = firstFieldError(field.state.meta.errors);

                      return (
                        <Field>
                          <Label htmlFor="sign-in-email">Email</Label>
                          <Input
                            id="sign-in-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            inputMode="email"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? "sign-in-email-error" : undefined}
                          />
                          {error ? (
                            <FieldMessage id="sign-in-email-error" variant="error">
                              {error}
                            </FieldMessage>
                          ) : null}
                        </Field>
                      );
                    }}
                  </form.Field>

                  <form.Field
                    name="password"
                    validators={{
                      onBlur: ({ value }) => validateSignInPassword(value) ?? undefined,
                      onSubmit: ({ value }) => validateSignInPassword(value) ?? undefined,
                    }}
                  >
                    {(field) => {
                      const error = firstFieldError(field.state.meta.errors);

                      return (
                        <Field>
                          <Label htmlFor="sign-in-password">Password</Label>
                          <Input
                            id="sign-in-password"
                            name="password"
                            type="password"
                            autoComplete="current-password"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? "sign-in-password-error" : undefined}
                          />
                          {error ? (
                            <FieldMessage id="sign-in-password-error" variant="error">
                              {error}
                            </FieldMessage>
                          ) : null}
                        </Field>
                      );
                    }}
                  </form.Field>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  loading={pending}
                  disabled={pending}
                  className="mt-8 w-full md:w-auto"
                >
                  {pending ? "Signing in…" : "Sign in"}
                </Button>

                <div className="mt-6 flex flex-col gap-y-6">
                  <p className="type-small">
                    <Link href={routes.forgotPassword} className={textLinkClassName}>
                      Forgot password?
                    </Link>
                  </p>

                  <p className="type-small text-slate">
                    New to LiveTickets?{" "}
                    <Link href={routes.signUp} className={textLinkClassName}>
                      Create an account
                    </Link>
                    .
                  </p>
                </div>
              </>
            );
          }}
        </form.Subscribe>
      </form>
    </div>
  );
}
