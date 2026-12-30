/**
 * @file What a correct response looks like, written out here on its own and not read from the app's
 * code, so that a mistake in the app's list cannot hide behind a copy of itself: the headers every
 * response carries, the directives of the Content Security Policy, and the session cookie's name.
 */

/** The name of the cookie that holds the session. */
export const SESSION_COOKIE = "__Host-planshelf-session";

/** Headers every response carries, with their exact values. */
export const EXACT_HEADERS = {
  "strict-transport-security": "max-age=63072000; includeSubDomains",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "x-robots-tag": "noindex, nofollow",
};

/** What `x-robots-tag` is instead on the one response search engines may list. */
export const INDEXABLE = "index, follow";

/**
 * Directives the Cache-Control header must contain. Next.js may add stricter ones of its own
 * on a page, and Vercel serves that header instead of the configured one, so the check looks
 * for these two, not for an exact value.
 */
export const CACHE_DIRECTIVES = ["private", "no-store"];

/** Features the Permissions-Policy must switch off. */
export const DISABLED_FEATURES = ["camera=()", "microphone=()", "geolocation=()", "payment=()"];

/** Directives the Content Security Policy must contain. */
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "'strict-dynamic'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];
