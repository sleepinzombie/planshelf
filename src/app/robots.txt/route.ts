/**
 * @file What search engines may request. By default, nothing. With the public home page on, its
 * one address and the build's files it needs, such as its styles and its picture. This is a route,
 * not a file in `public/`, because the answer depends on the deployment's switch. The request gate
 * does not run for it.
 */

import { textResponse } from "@/lib/auth/http";
import { isPublicSiteOn } from "@/lib/site/public-site";

// Read when requested, so that changing the switch does not need a new build to be noticed.
export const dynamic = "force-dynamic";

/**
 * Answers with the rules.
 * @returns The rules as plain text.
 */
export const GET = (): Response => {
  // `$` ends the address, so `/` is allowed and nothing under it is.
  const allowed = isPublicSiteOn() ? ["Allow: /$", "Allow: /_next/static/"] : [];
  return textResponse(200, ["User-agent: *", ...allowed, "Disallow: /", ""].join("\n"));
};
