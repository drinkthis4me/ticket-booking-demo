import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";

import { AuthHydrator } from "@/features/auth/components/auth-hydrator";
import { SiteFooter } from "@/components/site-footer/site-footer";
import { SiteHeader } from "@/components/site-header/site-header";
import { resolveSession } from "@/lib/api/data-access-layer";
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

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await resolveSession();

  return (
    <html lang="en" className={`${archivo.variable} ${archivo.className}`}>
      <body className="bg-background text-foreground flex min-h-screen flex-col font-sans antialiased">
        <AuthHydrator user={user} />
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
