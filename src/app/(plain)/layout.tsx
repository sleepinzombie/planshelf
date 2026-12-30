/**
 * @file The root layout for addresses that belong to no other part of the app.
 */

import { StoredThemeLayout } from "@/app/root-document";

export { metadata } from "@/app/root-document";

// Rendered on request like every route, so the scripts on the page carry the response's nonce.
export const dynamic = "force-dynamic";

export default StoredThemeLayout;
