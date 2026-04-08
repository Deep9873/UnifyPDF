import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { UserHydrator } from "@/components/auth/user-hydrator";
import { MaintenanceBanner } from "@/components/system/maintenance-banner";
import { GlobalAnnouncement } from "@/components/system/global-announcement";
import { CookieConsentBanner } from "@/components/system/cookie-consent-banner";
import { DeferredAdsenseScript } from "@/components/system/deferred-adsense-script";
import { PublicToolCatalogProvider } from "@/components/providers/public-tool-catalog-provider";
import { SITE_URL } from "@/lib/seo/config";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  title: "Free PDF Tools Online | UnifyPDF",
  description:
    "Merge, split, compress, convert, sign, and secure PDFs online with fast, private tools for students, teams, and everyday document workflows.",
  keywords: [
    "PDF tools",
    "merge PDF",
    "split PDF",
    "compress PDF",
    "convert PDF",
    "online PDF editor",
    "free PDF tools",
  ],
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: "/icon.png",
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  authors: [{ name: "UnifyPDF" }],
  openGraph: {
    title: "Free PDF Tools Online | UnifyPDF",
    description: "Fast, private PDF tools for merge, split, compress, convert, sign, and secure document workflows.",
    type: "website",
    locale: "en_US",
    siteName: "UnifyPDF",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Free PDF Tools Online | UnifyPDF",
    description: "Fast private PDF tools for merge, split, compress, convert, sign, and secure workflows.",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: googleSiteVerification ? { google: googleSiteVerification } : undefined,
};

import { ErrorBoundary } from "@/components/ui/error-boundary";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const enabledToolIds = await getEnabledPublicToolIds();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="preload" as="image" href="/logo.png" />
        <link rel="icon" href="/icon.png" sizes="any" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-icon.png" />
      </head>
      <body className={`${inter.variable} font-sans`}>
        <DeferredAdsenseScript publisherId={process.env.ADSENSE_PUBLISHER_ID} />
        <ThemeProvider>
          <PublicToolCatalogProvider enabledToolIds={enabledToolIds}>
            <ErrorBoundary>
              <UserHydrator />
              <GlobalAnnouncement />
              <MaintenanceBanner />
              <CookieConsentBanner />
              {children}
            </ErrorBoundary>
          </PublicToolCatalogProvider>
        </ThemeProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#fff",
              color: "#333",
              borderRadius: "12px",
              border: "1px solid #eee",
            },
          }}
        />
      </body>
    </html>
  );
}
