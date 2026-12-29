/**
 * @file The root layout of the public home page. It is always light, whatever the system or a
 * stored choice says, because the dark raw side against the white side is the page's idea.
 */

import { Red_Hat_Display, Red_Hat_Mono } from "next/font/google";

import { RootDocument } from "@/app/root-document";

export { metadata } from "@/app/root-document";

// Rendered on request like every route, so the scripts on the page carry the response's nonce.
export const dynamic = "force-dynamic";

const redHatDisplay = Red_Hat_Display({ variable: "--font-red-hat-display", subsets: ["latin"] });

const redHatMono = Red_Hat_Mono({ variable: "--font-red-hat-mono", subsets: ["latin"] });

/**
 * Wraps the page in the document with its own two fonts.
 * @param props - Layout props from Next.js.
 * @param props.children - The page.
 * @returns The document with the page in it.
 */
const SiteLayout = ({ children }: LayoutProps<"/">) => (
  <RootDocument theme="light">
    <div
      className={`${redHatDisplay.variable} ${redHatMono.variable} relative flex flex-1 flex-col`}
    >
      {children}
    </div>
  </RootDocument>
);

export default SiteLayout;
