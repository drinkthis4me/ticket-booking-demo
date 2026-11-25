import type { Metadata } from "next";
import { Suspense } from "react";

import { signInAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SignInFormSkeleton } from "@/features/auth/components/sign-in-form-skeleton";
import { guestOnly } from "@/lib/auth/data-access-layer";

export const metadata: Metadata = {
  title: "Sign in | LiveTickets",
  description: "Sign in to see your tickets, order history, and entry codes.",
  robots: { index: false, follow: false },
};

async function SignInContent() {
  await guestOnly();
  return <SignInForm action={signInAction} />;
}

export default async function SignInPage() {
  return (
    <AuthShell
      title="Sign in"
      intro="Use the email address you book with."
      aside="Your tickets, order history, and entry codes in one place."
    >
      <Suspense fallback={<SignInFormSkeleton />}>
        <SignInContent />
      </Suspense>
    </AuthShell>
  );
}
