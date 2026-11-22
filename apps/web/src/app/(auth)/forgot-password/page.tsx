import type { Metadata } from "next";

import { forgotPasswordAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { guestOnly } from "@/lib/api/data-access-layer";

export const metadata: Metadata = {
  title: "Forgot password | LiveTickets",
  description: "Request a password reset link for your LiveTickets account.",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage() {
  await guestOnly();

  return (
    <AuthShell
      title="Forgot password"
      intro="Enter the email address you use for LiveTickets and we’ll send a reset link."
      aside="The link works once and expires in 30 minutes."
    >
      <ForgotPasswordForm action={forgotPasswordAction} />
    </AuthShell>
  );
}
