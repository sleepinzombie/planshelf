/**
 * @file Reads who is signed in, for server components. It only reads the session cookie: pages
 * cannot set cookies, so refreshing tokens and ending sessions happen elsewhere.
 */

import "server-only";

import { getIronSession } from "iron-session";
import { cookies } from "next/headers";

import { getAuthConfig } from "./config";
import { isSignedInSession, sessionOptions, type SessionData } from "./session";

/** Who is looking at the page, as far as the session cookie says. */
export type Viewer =
  | { status: "signed-in"; id: number; login: string }
  | { status: "signed-out" }
  | { status: "not-configured" };

/**
 * Reads the session cookie and checks it against the allowlist.
 *
 * A deployment without the sign-in variables, such as a preview of a branch other than `main`,
 * reports `not-configured` instead of failing the whole page. The auth routes themselves still
 * fail loudly there.
 * @returns The viewer. Never includes a token.
 */
export const getViewer = async (): Promise<Viewer> => {
  let config;
  try {
    config = getAuthConfig();
  } catch {
    return { status: "not-configured" };
  }
  const session = await getIronSession<SessionData>(await cookies(), sessionOptions(config));
  if (!isSignedInSession(session) || !config.allowedUserIds.has(session.userId)) {
    return { status: "signed-out" };
  }
  return { status: "signed-in", id: session.userId, login: session.login };
};
