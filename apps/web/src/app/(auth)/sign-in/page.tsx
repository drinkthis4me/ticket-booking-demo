import type { Metadata } from "next";
import { Suspense } from "react";

import { signInAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { SignInFormSkeleton } from "@/features/auth/components/sign-in-form-skeleton";
import { guestOnly } from "@/lib/auth/data-access-layer";
import { parseCallbackUrl } from "@/features/auth/lib/parseCallbackUrl";

export const metadata: Metadata = {
  title: "Sign in | LiveTickets",
  description: "Sign in to see your tickets, order history, and entry codes.",
  robots: { index: false, follow: false },
};

interface SignInPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

async function SignInContent({ searchParams }: SignInPageProps) {
  await guestOnly();

  const params = await searchParams;
  const callbackUrl = parseCallbackUrl(params.callbackUrl);

  return <SignInForm action={signInAction} callbackUrl={callbackUrl} />;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <AuthShell
      title="Sign in"
      intro="Use the email address you book with."
      aside="Your tickets, order history, and entry codes in one place."
    >
      <Suspense fallback={<SignInFormSkeleton />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
