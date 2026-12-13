/**
 * @file The HTTP status a route tells the browser when GitHub fails, shared by the routes that read
 * the repository for a script on the page.
 */

import type { GitHubErrorKind } from "./reader/errors";

/**
 * GitHub's failures, as the status the browser is told. Anything that is not the user's own
 * problem is a 502, because the failure is GitHub's.
 */
export const STATUS_FOR: Readonly<Record<GitHubErrorKind, number>> = {
  unauthorized: 401,
  forbidden: 403,
  "not-found": 404,
  "rate-limited": 429,
  unavailable: 502,
  invalid: 502,
};
