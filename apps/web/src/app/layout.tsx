import { Suspense } from "react";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";

import { AuthStoreProvider } from "@/providers/auth-store-provider";
import { SessionErrorBoundary } from "@/features/auth/components/session-error-boundary";
import { SessionHydrator } from "@/features/auth/components/session-hydrator";
import { SiteFooter } from "@/components/site-footer/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  display: "swap",
  weight: "variable",
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: "LiveTickets — Live events, concerts, and theater tickets",
  description:
    "Discover concerts, sports, theater, and festivals. Find your next night out and book tickets with LiveTickets.",
};

export const viewport: Viewport = {
  themeColor: "#FAFBFC",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${archivo.className}`}>
      <body className="bg-background text-foreground flex min-h-screen flex-col font-sans antialiased">
        <AuthStoreProvider>
          <SessionErrorBoundary>
            <Suspense fallback={null}>
              <SessionHydrator />
            </Suspense>
          </SessionErrorBoundary>

          <SiteHeader />

          <main id="main" className="flex-1">
            {children}
          </main>

          <SiteFooter />
        </AuthStoreProvider>
      </body>
    </html>
  );
}
