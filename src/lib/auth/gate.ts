/**
 * @file The session check the request gate in `src/proxy.ts` runs on every request it sees.
 *
 * It unseals the session cookie, checks the user against the allowlist and the 7-day cap, and
 * refreshes an access token that is about to expire. Whenever it ends a session it revokes the
 * access token on GitHub and clears the cookie, the same way signing out does. Cookies are read
 * and written through the jar it is given, so it does not depend on Next.js.
 */

import "server-only";

import { getIronSession, type CookieJar, type IronSession } from "iron-session";

import type { AuthConfig } from "./config";
import { refreshTokens, revokeToken } from "./github";
import {
  SESSION_COOKIE,
  isSignedInSession,
  sessionOptions,
  sessionTtlSeconds,
  type SessionData,
} from "./session";

/** What the gate decided about a request. */
export type GateOutcome = "allowed" | "signed-out" | "forbidden";

/**
 * An access token is refreshed once it is this close to expiring, so a page that starts
 * loading just before expiry does not fail halfway through its GitHub calls.
 */
export const REFRESH_MARGIN_MS = 5 * 60 * 1000;

/**
 * Checks whether the session's access token is due for a refresh.
 * @param session - A complete signed-in session.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns Whether the token expires within {@link REFRESH_MARGIN_MS}, or already has.
 */
const needsRefresh = (session: SessionData, now: number): boolean =>
  session.accessTokenExpiresAt !== undefined &&
  session.accessTokenExpiresAt - now <= REFRESH_MARGIN_MS;

/**
 * Finds the refresh token, if it can still be used.
 * @param session - A complete signed-in session.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The refresh token, or undefined when there is none or it has expired.
 */
const usableRefreshToken = (session: SessionData, now: number): string | undefined =>
  session.refreshToken &&
  (session.refreshTokenExpiresAt === undefined || session.refreshTokenExpiresAt > now)
    ? session.refreshToken
    : undefined;

/**
 * Ends a session: revokes its access token on GitHub, so a copy of it stops working too, and
 * clears the cookie. A failed revocation is logged but does not keep the session alive.
 * @param config - The checked configuration.
 * @param session - The session to end.
 * @param outcome - What to report for the request.
 * @returns The outcome, for the caller to return.
 */
const endSession = async (
  config: AuthConfig,
  session: IronSession<SessionData> & SessionData,
  outcome: Exclude<GateOutcome, "allowed">,
): Promise<GateOutcome> => {
  await revokeToken(config, session.accessToken);
  session.destroy();
  return outcome;
};

/**
 * Decides whether a request may go on, refreshing or ending the session as needed.
 *
 * GitHub refresh tokens are single use. If two requests refresh at the same moment, GitHub
 * accepts only the first; the second sees a refused refresh and ends the session, so the user
 * has to sign in again. With one user that is rare and harmless, so there is no lock.
 *
 * The old access token is not revoked after a refresh: requests already in flight may still
 * be using it, and it expires on its own within {@link REFRESH_MARGIN_MS}.
 * @param jar - Reads the request's cookies and writes any cookies the response must set.
 * @param config - The checked configuration.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns `allowed` to let the request through, `signed-out` when there is no usable session,
 * or `forbidden` for a user outside the allowlist.
 * @example
 * const outcome = await checkSession(jar, getAuthConfig());
 */
export const checkSession = async (
  jar: CookieJar,
  config: AuthConfig,
  now: number = Date.now(),
): Promise<GateOutcome> => {
  const session = await getIronSession<SessionData>(jar, sessionOptions(config));
  if (!isSignedInSession(session)) {
    // A cookie that does not unseal into a whole session (expired, tampered with, or sealed
    // for something else) is cleared, so it is not unsealed again on every request.
    if (jar.read(SESSION_COOKIE) !== undefined) {
      session.destroy();
    }
    return "signed-out";
  }
  if (!config.allowedUserIds.has(session.userId)) {
    return endSession(config, session, "forbidden");
  }

  const ttl = sessionTtlSeconds(session.signedInAt, now);
  if (ttl === 0) {
    return endSession(config, session, "signed-out");
  }
  if (!needsRefresh(session, now)) {
    return "allowed";
  }

  const refreshToken = usableRefreshToken(session, now);
  const tokens = refreshToken ? await refreshTokens(config, refreshToken, now) : null;
  if (!tokens) {
    return endSession(config, session, "signed-out");
  }
  session.accessToken = tokens.accessToken;
  session.accessTokenExpiresAt = tokens.accessTokenExpiresAt;
  session.refreshToken = tokens.refreshToken;
  session.refreshTokenExpiresAt = tokens.refreshTokenExpiresAt;
  // The new seal lasts another 8 hours, cut short at the 7-day cap. `signedInAt` stays as it
  // was, so refreshing never moves the cap.
  session.updateConfig(sessionOptions(config, ttl));
  await session.save();
  return "allowed";
};
