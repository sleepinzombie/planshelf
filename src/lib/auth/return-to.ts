/**
 * @file Cleans the `returnTo` value given to sign-in, so it can only ever point back into the
 * app and never to another site.
 */

/** The route that starts sign-in. */
export const SIGN_IN_PATH = "/auth/login";

/** Where to go after sign-in when `returnTo` is missing or unsafe. */
export const DEFAULT_RETURN_TO = "/";

/** Longer values are refused rather than trimmed, since nothing in the app needs them. */
const MAX_LENGTH = 2048;

/** A placeholder origin used only to parse a relative path. */
const PARSE_BASE = "https://planshelf.invalid";

/**
 * Turns a requested `returnTo` into a safe path inside the app.
 *
 * Only a path that starts with a single `/` is accepted. Anything that a browser could read
 * as another host is refused: `//host`, backslashes (which browsers treat as slashes),
 * whitespace and control characters, and absolute URLs. Paths under `/auth/` are refused too,
 * so sign-in can never send someone straight back into itself.
 * @param value - The requested value, usually from the query string.
 * @returns A path with its query and fragment, or {@link DEFAULT_RETURN_TO}.
 * @example
 * safeReturnTo("/plans?status=active"); // "/plans?status=active"
 * safeReturnTo("//evil.example"); // "/"
 */
export const safeReturnTo = (value: string | null | undefined): string => {
  if (
    !value ||
    value.length > MAX_LENGTH ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\s\p{Cc}]/u.test(value)
  ) {
    return DEFAULT_RETURN_TO;
  }
  let url: URL;
  try {
    url = new URL(value, PARSE_BASE);
  } catch {
    return DEFAULT_RETURN_TO;
  }
  if (url.origin !== PARSE_BASE || url.pathname === "/auth" || url.pathname.startsWith("/auth/")) {
    return DEFAULT_RETURN_TO;
  }
  return `${url.pathname}${url.search}${url.hash}`;
};
