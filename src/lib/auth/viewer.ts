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

import { avatarUrl } from "./avatar";
import { getAuthConfig } from "./config";
import { SIGN_IN_PATH } from "./return-to";
import { hasSessionExpired, isSignedInSession, sessionOptions, type SessionData } from "./session";

/** The signed-in user, as pages may see them. It never includes a token. */
export type Viewer = {
  /** The numeric GitHub user ID. */
  id: number;
  /** The GitHub login, for display only. */
  login: string;
  /** The address of the user's GitHub profile picture. */
  avatarUrl: string;
};

/**
 * Reads the session and checks it again: it has to be complete, belong to someone on the
 * allowlist and not have run out. Anything else redirects to sign-in, which is the same for
 * route handlers, since none of these outcomes should reach them past the gate and none of them
 * send any content.
 *
 * Wrapped in React's `cache`, so a page and its components share one check per render.
 * @returns The session.
 */
const requireSession = cache(async (): Promise<SessionData> => {
  const config = getAuthConfig();
  const session = await getIronSession<SessionData>(await cookies(), sessionOptions(config));
  if (
    !isSignedInSession(session) ||
    !config.allowedUserIds.has(session.userId) ||
    hasSessionExpired(session)
  ) {
    redirect(SIGN_IN_PATH);
  }
  return session;
});

/**
 * Returns the signed-in user, or redirects to sign-in when there is no usable session: none at
 * all, a user outside the allowlist, an expired access token, or one past the 7-day cap.
 * @returns The signed-in user, without any token.
 * @example
 * const Page = async () => {
 *   const user = await requireUser();
 *   return <p>Signed in as {user.login}</p>;
 * };
 */
export const requireUser = async (): Promise<Viewer> => {
  const session = await requireSession();
  return { id: session.userId, login: session.login, avatarUrl: avatarUrl(session.userId) };
};

/**
 * Returns the signed-in user's GitHub access token, for server code that reads the repository
 * as that user. It makes the same checks as {@link requireUser}. The token stays on the server:
 * never put it in props, responses, logs or anything a browser can see.
 * @returns The access token.
 * @example
 * const token = await requireAccessToken();
 */
export const requireAccessToken = async (): Promise<string> => (await requireSession()).accessToken;
