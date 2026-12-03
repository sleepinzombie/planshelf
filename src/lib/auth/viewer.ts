/**
 * @file The server-side check that pages and route handlers run before showing anything
 * private. The request gate in `src/proxy.ts` has already checked the session, and refreshed
 * it if needed, before these run; checking again here, next to the code that uses the result,
 * means a gap in the gate's matcher cannot expose anything on its own.
 *
 * It only reads the session cookie. Pages cannot set cookies, so refreshing tokens and ending
 * sessions stay in the gate.
 */

import "server-only";

import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { getAuthConfig } from "./config";
import { SIGN_IN_PATH } from "./return-to";
import {
  hasSessionExpired,
  isSignedInSession,
  sessionOptions,
  type SessionData,
} from "./session";

/** The signed-in user, as pages may see them. It never includes a token. */
export type Viewer = {
  /** The numeric GitHub user ID. */
  id: number;
  /** The GitHub login, for display only. */
  login: string;
};

/**
 * Returns the signed-in user, or redirects to sign-in when there is no usable session: none at
 * all, a user outside the allowlist, an expired access token, or one past the 7-day cap. The
 * redirect is the same for route handlers, since none of these outcomes should reach them
 * past the gate, and none of them send any content.
 *
 * Wrapped in React's `cache`, so a page and its components share one check per render.
 * @returns The signed-in user.
 * @example
 * const Page = async () => {
 *   const user = await requireUser();
 *   return <p>Signed in as {user.login}</p>;
 * };
 */
export const requireUser = cache(async (): Promise<Viewer> => {
  const config = getAuthConfig();
  const session = await getIronSession<SessionData>(await cookies(), sessionOptions(config));
  if (
    !isSignedInSession(session) ||
    !config.allowedUserIds.has(session.userId) ||
    hasSessionExpired(session)
  ) {
    redirect(SIGN_IN_PATH);
  }
  return { id: session.userId, login: session.login };
});
