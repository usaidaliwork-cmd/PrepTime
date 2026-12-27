import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteAnalytics } from "@/components/layout/SiteAnalytics";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { TabBar } from "@/components/layout/TabBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Notice } from "@/components/ui/Notice";
import { SITE_URL } from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: siteConfig.title, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: { siteName: siteConfig.name, type: "website", locale: "en_PK" },
  twitter: { card: "summary_large_image" },
  // Optional: the code from Google Search Console's "HTML tag" check, if you verify that way.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#04332a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <Suspense>
          <Notice />
        </Suspense>
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <Suspense>
          <TabBar />
        </Suspense>
        <SiteAnalytics />
      </body>
    </html>
  );
}
