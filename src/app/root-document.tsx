/**
 * @file The document every root layout puts around its pages: fonts, global styles and page
 * metadata. Each part of the app has a root layout of its own, so it can decide its colour scheme,
 * and each of those layouts also has to make its routes render on request.
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactElement, ReactNode } from "react";

import { THEME_COOKIE, forcedTheme, type ForcedTheme } from "@/lib/preferences/theme";
import "./globals.css";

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
 * Wraps a part of the app in the document shell with the app's fonts applied.
 * @param props - The component's props.
 * @param props.theme - The colour scheme to force, or undefined to follow the system.
 * @param props.children - The page or nested layout to render.
 * @returns The `html` and `body` elements around the page.
 * @example
 * <RootDocument theme="light">{children}</RootDocument>
 */
export const RootDocument = ({
  theme,
  children,
}: {
  theme: ForcedTheme | undefined;
  children: ReactNode;
}): ReactElement => (
  <html
    lang="en"
    data-theme={theme}
    className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
  >
    <body className="min-h-full flex flex-col">{children}</body>
  </html>
);

/**
 * A root layout for pages that have nothing of their own around them, with the stored colour
 * scheme applied.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The document with the page in it.
 */
export const StoredThemeLayout = async ({ children }: { children: ReactNode }) => (
  <RootDocument theme={forcedTheme((await cookies()).get(THEME_COOKIE)?.value)}>
    {children}
  </RootDocument>
);
