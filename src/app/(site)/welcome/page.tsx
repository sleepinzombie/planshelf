/**
 * @file The public home page's route. It is never visited by this address: the request gate shows
 * it at `/` to someone who is not signed in, and redirects a request for `/welcome` there.
 */

import type { Metadata } from "next";

import share from "@/features/site/share.png";
import { SitePage } from "@/features/site/site-page";

const TITLE = "Planshelf: your plans are Markdown, they needn't read like it";
const DESCRIPTION =
  "Browse, search and read a GitHub repository of Markdown plans and docs. The files stay where they are.";

/**
 * What search engines and link previews read. It replaces the layout's `noindex`, which every other
 * page keeps. The visitor only ever sees this page at `/`, so that is its canonical address.
 * @returns The page's metadata.
 */
export const generateMetadata = (): Metadata => {
  // The request gate refuses to run without the app's origin, so it is set whenever this renders.
  const origin = process.env.APP_ORIGIN;
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/" },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "Planshelf",
      url: "/",
      title: TITLE,
      description: DESCRIPTION,
      images: [
        {
          url: share.src,
          width: share.width,
          height: share.height,
          alt: "A plan shown as raw Markdown on one side and as a readable page on the other.",
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
};

/**
 * Renders the page.
 * @returns The public home page.
 */
const Welcome = () => <SitePage />;

export default Welcome;
