/**
 * @file The root layout shared by every page: fonts, global styles and page metadata. It also
 * makes every route render on request.
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";

import { THEME_COOKIE, forcedTheme } from "@/lib/preferences/theme";
import "./globals.css";

// Every route renders on request. Nothing is generated at build time or cached by the CDN,
// because pages will show private content and a nonce-based Content Security Policy needs a
// fresh nonce on every response. Child segments inherit this setting.
export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Planshelf",
  description: "A private viewer for a repository of plans and docs.",
  robots: { index: false, follow: false },
};

/**
 * Wraps every page in the document shell with the app's fonts applied.
 * @param props - Layout props from Next.js.
 * @param props.children - The page or nested layout to render.
 * @returns The `html` and `body` elements around the page, with the stored colour scheme applied.
 */
const RootLayout = async ({ children }: LayoutProps<"/">) => (
  <html
    lang="en"
    data-theme={forcedTheme((await cookies()).get(THEME_COOKIE)?.value)}
    className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
  >
    <body className="min-h-full flex flex-col">{children}</body>
  </html>
);

export default RootLayout;
