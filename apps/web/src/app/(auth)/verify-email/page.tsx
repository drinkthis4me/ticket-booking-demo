import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmail } from "@/features/auth/components/verify-email";

export const metadata: Metadata = {
  title: "Verify your email | LiveTickets",
  description: "Verify your email to buy tickets with LiveTickets.",
  robots: { index: false, follow: false },
};

function VerifyEmailFallback() {
  return (
    <section className="page-container pt-8 pb-16 md:pt-12 md:pb-24" aria-busy="true">
      <p className="type-body text-slate">Loading…</p>
      <div className="bg-brand-ink mt-2 h-0.5 w-full" />
    </section>
  );
}

interface VerifyEmailPageProps {
  searchParams: Promise<{
    token?: string;
  }>;
}

async function VerifyEmailLoader({ searchParams }: VerifyEmailPageProps) {
  const { token } = await searchParams;
  return <VerifyEmail token={token ?? ""} />;
}

export default function VerifyEmailPage({ searchParams }: VerifyEmailPageProps) {
  return (
    <Suspense fallback={<VerifyEmailFallback />}>
      <VerifyEmailLoader searchParams={searchParams} />
    </Suspense>
  );
}
