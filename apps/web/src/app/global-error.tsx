"use client";

import { useEffect } from "react";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

import { StatusPage } from "@/components/status-page/status-page";
import { Wordmark } from "@/components/site-header/wordmark";
import { routes } from "@/lib/routes";
import { textLinkClassName } from "@/lib/styles";

import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  display: "swap",
  weight: "variable",
  variable: "--font-archivo",
});

type GlobalErrorProps = {
  error: unknown;
  retry: () => void;
};

/**
 * Last-resort boundary for the root layout.  See DESIGN.md 11.13.
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${archivo.variable} ${archivo.className}`}>
      <body className="bg-paper text-brand-ink flex min-h-screen flex-col font-sans antialiased">
        <title>Something went wrong | LiveTickets</title>

        <header className="border-ash h-14 border-b md:h-16">
          <div className="page-container flex h-full items-center">
            <Wordmark />
          </div>
        </header>

        <main className="flex-1">
          <StatusPage
            code="500"
            label="Something went wrong"
            title="We couldn’t load this page."
            description="Try again. If you were buying tickets, check My tickets before paying again."
          >
            <Button size="lg" onClick={() => retry()}>
              Try again
            </Button>
            <Link href={routes.tickets} className={`${textLinkClassName} type-small`}>
              My tickets
            </Link>
          </StatusPage>
        </main>
      </body>
    </html>
  );
}
