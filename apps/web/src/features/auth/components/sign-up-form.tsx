"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "@tanstack/react-form-nextjs";
import { Button } from "@ticket-booking/ui/components/button";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";
import { initialSignUpActionState, type SignUpAction } from "@/features/auth/lib/auth-action-state";
import { useCountDown } from "@/hooks/use-count-down";
import { clientApiRequest } from "@/lib/api/client-http";
import { routes, signInHref } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";
import {
  firstFieldError,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
} from "@/features/auth/lib/auth-validation";

import {
  AuthErrorSummary,
  type AuthFieldError,
} from "@/features/auth/components/auth-error-summary";
import { EmailSentDialog } from "./email-sent-dialog";

const RESEND_COOLDOWN_SECONDS = 45;

interface SignUpFormProps {
  action: SignUpAction;
  callbackUrl?: string;
}

export function SignUpForm({ action, callbackUrl }: SignUpFormProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const [actionState, formAction, pending] = useActionState(action, initialSignUpActionState);
  const { remaining, isRunning, start: startCooldown } = useCountDown();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [resendPending, setResendPending] = useState(false);

  useEffect(() => {
    if (actionState.status === "error") {
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }, [actionState]);

  function focusSummary() {
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  const form = useForm({
    defaultValues: { email: "", password: "", confirmation: "" },
    onSubmitInvalid: focusSummary,
    onSubmit: ({ value }) => {
      const formData = new FormData();

      formData.set("email", value.email);
      formData.set("password", value.password);
      formData.set("confirmPassword", value.confirmation);
      startTransition(() => formAction(formData));
    },
  });

  async function resendVerificationEmail() {
    if (actionState.status !== "success" || resendPending || isRunning) {
      return;
    }

    setResendPending(true);

    try {
      await clientApiRequest("/auth/email-verification/send", {
        method: "POST",
        body: { email: actionState.email },
      });

      startCooldown(RESEND_COOLDOWN_SECONDS);
      setDialogOpen(true);
    } catch {
      // Keep the button available so the visitor can try again.
    } finally {
      setResendPending(false);
    }
  }

  if (actionState.status === "success") {
    return (
      <section>
        <p className="type-body text-brand-ink wrap-anywhere">
          We sent a verification link to {actionState.email}. Verify your email to buy tickets.
        </p>
        <p className="type-small text-slate mt-4">
          Once verified,{" "}
          <Link href={signInHref(callbackUrl)} className={textLinkClassName}>
            sign in
          </Link>
          .
        </p>
        <Button
          type="button"
          size="lg"
          className="mt-8"
          loading={resendPending}
          disabled={resendPending || isRunning}
          onClick={() => void resendVerificationEmail()}
        >
          {remaining !== null ? (
            <>
              Resend in <span className="tabular">{remaining}</span>s
            </>
          ) : (
            "Resend"
          )}
        </Button>

        <EmailSentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </section>
    );
  }

  return (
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
          confirmationErrors: state.fieldMeta.confirmation?.errors,
          submissionAttempts: state.submissionAttempts,
        })}
      >
        {(state) => {
          const summaryErrors: AuthFieldError[] = [];

          if (actionState.status === "error") {
            summaryErrors.push({ id: "sign-up-email", message: actionState.message });
          }

          const showSubmitErrors = state.submissionAttempts > 0;
          const emailError = showSubmitErrors ? firstFieldError(state.emailErrors) : undefined;
          const passwordError = showSubmitErrors
            ? firstFieldError(state.passwordErrors)
            : undefined;
          const confirmationError = showSubmitErrors
            ? firstFieldError(state.confirmationErrors)
            : undefined;

          if (emailError) {
            summaryErrors.push({ id: "sign-up-email", message: emailError });
          }

          if (passwordError) {
            summaryErrors.push({ id: "sign-up-password", message: passwordError });
          }

          if (confirmationError) {
            summaryErrors.push({ id: "sign-up-confirmation", message: confirmationError });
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
                        <Label htmlFor="sign-up-email">Email</Label>
                        <Input
                          id="sign-up-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? "sign-up-email-error" : undefined}
                        />
                        {error ? (
                          <FieldMessage id="sign-up-email-error" variant="error">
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
                    onBlur: ({ value }) => validatePassword(value) ?? undefined,
                    onSubmit: ({ value }) => validatePassword(value) ?? undefined,
                  }}
                >
                  {(field) => {
                    const error = firstFieldError(field.state.meta.errors);

                    return (
                      <Field>
                        <Label htmlFor="sign-up-password">Password</Label>
                        <Input
                          id="sign-up-password"
                          name="password"
                          type="password"
                          autoComplete="new-password"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={
                            error ? "sign-up-password-error" : "sign-up-password-hint"
                          }
                        />
                        {error ? (
                          <FieldMessage id="sign-up-password-error" variant="error">
                            {error}
                          </FieldMessage>
                        ) : (
                          <FieldMessage id="sign-up-password-hint">
                            Use at least 8 characters.
                          </FieldMessage>
                        )}
                      </Field>
                    );
                  }}
                </form.Field>

                <form.Field
                  name="confirmation"
                  validators={{
                    onBlur: ({ value, fieldApi }) =>
                      validatePasswordConfirmation(
                        fieldApi.form.getFieldValue("password"),
                        value,
                      ) ?? undefined,
                    onSubmit: ({ value, fieldApi }) =>
                      validatePasswordConfirmation(
                        fieldApi.form.getFieldValue("password"),
                        value,
                      ) ?? undefined,
                  }}
                >
                  {(field) => {
                    const error = firstFieldError(field.state.meta.errors);

                    return (
                      <Field>
                        <Label htmlFor="sign-up-confirmation">Confirm password</Label>
                        <Input
                          id="sign-up-confirmation"
                          name="confirmPassword"
                          type="password"
                          autoComplete="new-password"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? "sign-up-confirmation-error" : undefined}
                        />
                        {error ? (
                          <FieldMessage id="sign-up-confirmation-error" variant="error">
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
                {pending ? "Creating account…" : "Create account"}
              </Button>

              <p className="type-caption text-slate mt-6">
                By creating an account you agree to the{" "}
                <Link href={routes.terms} className={textLinkClassName}>
                  Terms
                </Link>{" "}
                and{" "}
                <Link href={routes.privacy} className={textLinkClassName}>
                  Privacy Policy
                </Link>
                .
              </p>

              <p className="type-small text-slate mt-4">
                Already have an account?{" "}
                <Link href={signInHref(callbackUrl)} className={textLinkClassName}>
                  Sign in
                </Link>
                .
              </p>
            </>
          );
        }}
      </form.Subscribe>
    </form>
  );
}
