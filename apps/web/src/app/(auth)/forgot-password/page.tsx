import type { Metadata } from "next";
import { Suspense } from "react";

import { forgotPasswordAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { ForgotPasswordFormSkeleton } from "@/features/auth/components/forgot-password-form-skeleton";
import { guestOnly } from "@/lib/auth/data-access-layer";

export const metadata: Metadata = {
  title: "Forgot password | LiveTickets",
  description: "Request a password reset link for your LiveTickets account.",
  robots: { index: false, follow: false },
};

async function ForgotPasswordContent() {
  await guestOnly();
  return <ForgotPasswordForm action={forgotPasswordAction} />;
}

export default async function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot password"
      intro="Enter the email address you use for LiveTickets and we’ll send a reset link."
      aside="The link works once and expires in 30 minutes."
    >
      <Suspense fallback={<ForgotPasswordFormSkeleton />}>
        <ForgotPasswordContent />
      </Suspense>
    </AuthShell>
  );
}
