"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FetchError } from "ofetch";
import { Button } from "@ticket-booking/ui/components/button";
import { Field, FieldMessage, Label } from "@ticket-booking/ui/components/field";
import { Input } from "@ticket-booking/ui/components/input";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { validateEmail } from "@/features/auth/lib/auth-validation";
import { useCountDown } from "@/hooks/use-count-down";
import { clientApiRequest } from "@/lib/api/client-http";
import { getProblemDetails } from "@/lib/api/problem";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

import { EmailSentDialog } from "./email-sent-dialog";

const RESEND_COOLDOWN_SECONDS = 45;

type VerifyStatus = "pending" | "success" | "expired" | "error";

interface VerifyEmailProps {
  token: string;
}

/**
 * Account email verification screen (DESIGN.md §11.11). Consumes the single-use
 * token from `/verify-email?token=...` and moves the visitor toward buying.
 */
export function VerifyEmail({ token }: VerifyEmailProps) {
  const [status, setStatus] = useState<VerifyStatus>(() => (token ? "pending" : "error"));
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { remaining, isRunning, start: startCooldown } = useCountDown();

  useEffect(() => {
    const controller = new AbortController();

    async function verify(tokenValue: string) {
      if (!tokenValue) {
        setStatus("error");
        return;
      }

      setStatus("pending");

      try {
        await clientApiRequest("/auth/email-verification/verify", {
          method: "POST",
          body: { token: tokenValue },
          signal: controller.signal,
        });

        setStatus("success");
      } catch (error) {
        if (controller.signal.aborted) return;

        if (error instanceof FetchError) {
          const problem = getProblemDetails(error);
          const code = problem?.code;
          const status = problem?.status ?? error.status ?? error.statusCode;

          if (code === INTERNAL_ERROR_CODE.INVALID_OR_EXPIRED_VERIFICATION_LINK || status === 400) {
            setStatus("expired");
            return;
          }
        }

        setStatus("error");
      }
    }

    void verify(token);

    return () => {
      controller.abort();
    };
  }, [token]);

  async function resendEmail() {
    const validationError = validateEmail(email);

    setEmailError(validationError);

    if (validationError || isRunning) return;

    setResendLoading(true);

    try {
      await clientApiRequest("/auth/email-verification/send", {
        method: "POST",
        body: { email: email.trim() },
      });

      startCooldown(RESEND_COOLDOWN_SECONDS);
      setDialogOpen(true);
    } catch {
      // Keep the form available so the visitor can try again.
    } finally {
      setResendLoading(false);
    }
  }

  const resendForm = (
    <form
      noValidate
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        void resendEmail();
      }}
    >
      <Field className="max-w-2xl">
        <Label htmlFor="verify-email-email">Email</Label>
        <Input
          id="verify-email-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError(null);
          }}
          onBlur={() => setEmailError(validateEmail(email))}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "verify-email-email-error" : undefined}
        />
        {emailError ? (
          <FieldMessage id="verify-email-email-error" variant="error">
            {emailError}
          </FieldMessage>
        ) : null}
      </Field>

      <Button
        type="submit"
        size="lg"
        className="mt-4"
        loading={resendLoading}
        disabled={resendLoading || isRunning}
      >
        {remaining !== null ? (
          <>
            Send a new link in <span className="tabular">{remaining}</span>s
          </>
        ) : (
          "Send a new link"
        )}
      </Button>
    </form>
  );

  if (status === "pending") {
    return (
      <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24">
        <Button size="lg" loading disabled>
          Verifying…
        </Button>
      </section>
    );
  }

  if (status === "success") {
    return (
      <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24">
        <p className="type-body-lg text-brand-ink max-w-[52ch]">
          Email verified. Sign in and start booking tickets.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href={routes.signIn}>Sign in</Link>
        </Button>
      </section>
    );
  }

  if (status === "expired") {
    return (
      <>
        <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24">
          <p className="type-body-lg text-brand-ink max-w-[52ch]">
            Link expired. Enter your email and we’ll send a new verification link.
          </p>
          {resendForm}
        </section>

        <EmailSentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      </>
    );
  }

  return (
    <>
      <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24">
        <div role="alert" className="border-signal bg-red-wash border border-l-2 p-4">
          <h1 className="type-title text-signal font-semibold">Something went wrong</h1>
          <p className="type-small text-slate mt-2">
            We couldn’t verify your email. Enter your email and we’ll send a new verification link.
          </p>
          {resendForm}

          <p className="type-small text-slate mt-2">
            Need help?{" "}
            <Link href={routes.support} className={textLinkClassName}>
              Contact support
            </Link>
            .
          </p>
        </div>
      </section>

      <EmailSentDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}
