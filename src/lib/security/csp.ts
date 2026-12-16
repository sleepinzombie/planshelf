/**
 * @file The Content Security Policy sent with every response the proxy handles. It is built
 * per request around a fresh nonce, because only a policy that changes on every response can
 * allow the scripts Next.js adds to a page without also allowing an attacker's.
 */

import { randomBytes } from "node:crypto";

import { AVATAR_HOST } from "@/lib/auth/avatar";

/**
 * The policy for the images the app serves from the repository. An image is a file the repository
 * holds, so it is treated as untrusted: nothing may load from anywhere, nothing may frame it, and
 * `sandbox` without `allow-scripts` means a script inside an SVG that is opened on its own does not
 * run. Inline styles stay allowed, because a picture needs them, and cannot run anything.
 */
export const MEDIA_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox";

/**
 * Creates the random value that marks a request's own inline scripts and styles as trusted.
 * @returns 16 random bytes as base64, so it can sit inside a `'nonce-...'` source.
 */
export const createNonce = (): string => randomBytes(16).toString("base64");

/**
 * Builds the policy for one response.
 *
 * `strict-dynamic` lets the nonced scripts load the rest of the app's scripts, and makes
 * browsers ignore host allowlists for scripts. `object-src` and `base-uri` are closed, since
 * nothing here needs plugins or a `<base>` tag, and `form-action` and `frame-ancestors` stop
 * forms posting elsewhere and the app being framed. Everything else falls back to the app's
 * own origin through `default-src`.
 * @param nonce - The request's nonce.
 * @param isDev - Whether the dev server is running. React needs `eval` there to rebuild
 * server error stacks in the browser, the dev overlay sets inline styles that no nonce can
 * cover, and the dev server is served over plain HTTP, so the upgrade to HTTPS is left out.
 * Production never gets any of these.
 * @returns The header value.
 * @example
 * contentSecurityPolicy("abc", false); // "default-src 'self'; script-src 'self' 'nonce-abc' ..."
 */
export const contentSecurityPolicy = (nonce: string, isDev: boolean): string =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    isDev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    `img-src 'self' blob: data: ${AVATAR_HOST}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
