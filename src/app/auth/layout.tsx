/**
 * @file The root layout of the pages for signing in and out.
 */

import { StoredThemeLayout } from "@/app/root-document";

export { metadata } from "@/app/root-document";

// Every route renders on request. Nothing is generated at build time or cached by the CDN,
// because a nonce-based Content Security Policy needs a fresh nonce on every response.
export const dynamic = "force-dynamic";

export default StoredThemeLayout;
