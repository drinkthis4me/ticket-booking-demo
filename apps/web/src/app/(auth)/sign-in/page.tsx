import type { Metadata } from "next";

import { signInAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { guestOnly } from "@/lib/api/data-access-layer";

export const metadata: Metadata = {
  title: "Sign in | LiveTickets",
  description: "Sign in to see your tickets, order history, and entry codes.",
  robots: { index: false, follow: false },
};

export default async function SignInPage() {
  await guestOnly();

  return (
    <AuthShell
      title="Sign in"
      intro="Use the email address you book with."
      aside="Your tickets, order history, and entry codes in one place."
    >
      <SignInForm action={signInAction} />
    </AuthShell>
  );
}
