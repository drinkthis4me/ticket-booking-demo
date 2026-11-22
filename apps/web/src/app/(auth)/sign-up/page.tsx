import type { Metadata } from "next";

import { signUpAction } from "@/features/auth/lib/actions";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { guestOnly } from "@/lib/api/data-access-layer";

export const metadata: Metadata = {
  title: "Create an account | LiveTickets",
  description: "Create a LiveTickets account to keep your tickets and orders together.",
  robots: { index: false, follow: false },
};

export default async function SignUpPage() {
  await guestOnly();

  return (
    <AuthShell
      title="Create an account"
      intro="One account keeps every ticket and order in the same place."
      aside="You can browse and choose seats without an account."
    >
      <SignUpForm action={signUpAction} />
    </AuthShell>
  );
}
