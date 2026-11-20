"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "@tanstack/react-form-nextjs";
import { Button } from "@ticket-booking/ui/components/button";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";

import {
  initialForgotPasswordActionState,
  type ForgotPasswordAction,
} from "@/features/auth/lib/auth-action-state";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";
import { firstFieldError, validateEmail } from "@/features/auth/lib/auth-validation";

import {
  AuthErrorSummary,
  type AuthFieldError,
} from "@/features/auth/components/auth-error-summary";

type ForgotPasswordFormProps = {
  action: ForgotPasswordAction;
};

type ForgotPasswordFormInstanceProps = ForgotPasswordFormProps & {
  autoFocusEmail: boolean;
  onUseDifferentEmail: () => void;
};

export function ForgotPasswordForm({ action }: ForgotPasswordFormProps) {
  const [instance, setInstance] = useState(0);

  return (
    <ForgotPasswordFormInstance
      key={instance}
      action={action}
      autoFocusEmail={instance > 0}
      onUseDifferentEmail={() => setInstance((current) => current + 1)}
    />
  );
}

/**
 * Remounting this instance is how "Use a different email" resets both TanStack
 * Form and `useActionState`. That keeps confirmation state derived from the
 * latest action result instead of mirroring it into local state in an effect.
 */
function ForgotPasswordFormInstance({
  action,
  autoFocusEmail,
  onUseDifferentEmail,
}: ForgotPasswordFormInstanceProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [actionState, formAction, pending] = useActionState(
    action,
    initialForgotPasswordActionState,
  );

  useEffect(() => {
    if (actionState.status === "error") {
      requestAnimationFrame(() => summaryRef.current?.focus());
    }
  }, [actionState]);

  useEffect(() => {
    if (autoFocusEmail) {
      requestAnimationFrame(() => emailRef.current?.focus());
    }
  }, [autoFocusEmail]);

  function focusSummary() {
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  const form = useForm({
    defaultValues: { email: "" },
    onSubmitInvalid: focusSummary,
    onSubmit: ({ value }) => {
      const formData = new FormData();

      formData.set("email", value.email);
      startTransition(() => formAction(formData));
    },
  });

  if (actionState.status === "success") {
    return (
      <div>
        <div className="mt-6">
          <p className="type-body text-brand-ink">
            Check your email. The link expires in 30 minutes.
          </p>
          <p className="type-small text-slate mt-2 break-all">
            We sent a reset link to {actionState.email}.
          </p>
          <button
            type="button"
            onClick={onUseDifferentEmail}
            className={`type-small mt-6 ${textLinkClassName}`}
          >
            Use a different email
          </button>
        </div>

        <p className="type-small text-slate mt-8">
          Remembered it?{" "}
          <Link href={routes.signIn} className={textLinkClassName}>
            Back to sign in
          </Link>
          .
        </p>
      </div>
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
          submissionAttempts: state.submissionAttempts,
        })}
      >
        {(state) => {
          const summaryErrors: AuthFieldError[] = [];

          if (actionState.status === "error") {
            summaryErrors.push({ id: "forgot-password-email", message: actionState.message });
          }

          const showSubmitErrors = state.submissionAttempts > 0;
          const emailError = showSubmitErrors ? firstFieldError(state.emailErrors) : undefined;

          if (emailError) {
            summaryErrors.push({ id: "forgot-password-email", message: emailError });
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
                        <Label htmlFor="forgot-password-email">Email</Label>
                        <Input
                          ref={emailRef}
                          id="forgot-password-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) => field.handleChange(event.target.value)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? "forgot-password-email-error" : undefined}
                        />
                        {error ? (
                          <FieldMessage id="forgot-password-email-error" variant="error">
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
                {pending ? "Sending reset link…" : "Send reset link"}
              </Button>

              <p className="type-small text-slate mt-6">
                Remembered it?{" "}
                <Link href={routes.signIn} className={textLinkClassName}>
                  Back to sign in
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
