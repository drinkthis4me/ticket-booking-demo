import type { Metadata } from "next";
import { Suspense } from "react";

import { signUpAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { SignUpFormSkeleton } from "@/features/auth/components/sign-up-form-skeleton";
import { guestOnly } from "@/lib/auth/data-access-layer";
import { parseCallbackUrl } from "@/features/auth/lib/parseCallbackUrl";

export const metadata: Metadata = {
  title: "Create an account | LiveTickets",
  description: "Create a LiveTickets account to keep your tickets and orders together.",
  robots: { index: false, follow: false },
};

interface SignUpPageProps {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}

async function SignUpContent({ searchParams }: SignUpPageProps) {
  await guestOnly();

  const params = await searchParams;
  const callbackUrl = parseCallbackUrl(params.callbackUrl);

  return <SignUpForm action={signUpAction} callbackUrl={callbackUrl} />;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  return (
    <AuthShell
      title="Create an account"
      intro="One account keeps every ticket and order in the same place."
      aside="You can browse and choose seats without an account."
    >
      <Suspense fallback={<SignUpFormSkeleton />}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
