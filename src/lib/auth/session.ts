/**
 * @file The two sealed cookies sign-in uses: the session itself, and the short-lived record of a
 * sign-in in progress (its `state`, PKCE verifier and `returnTo`). Both are encrypted and
 * signed by iron-session with `SESSION_SECRET`, and neither is readable by page scripts.
 */

import "server-only";

import type { SessionOptions } from "iron-session";

import type { AuthConfig } from "./config";

/** What the session cookie holds once someone has signed in. */
export type SessionData = {
  /** The numeric GitHub user ID, which never changes, unlike the login. */
  userId: number;
  /** The GitHub login, for display only. */
  login: string;
  /** The user access token. It stays on the server and is never sent to the browser. */
  accessToken: string;
  /** When the access token expires, in milliseconds since the epoch. */
  accessTokenExpiresAt?: number;
  /** The refresh token, present when the GitHub App issues expiring tokens. */
  refreshToken?: string;
  /** When the refresh token expires, in milliseconds since the epoch. */
  refreshTokenExpiresAt?: number;
  /** When the user signed in, in milliseconds since the epoch. Refreshes never move it. */
  signedInAt: number;
};

/** What the sign-in cookie holds between `/auth/login` and `/auth/callback`. */
export type LoginAttempt = {
  /** The `state` sent to GitHub. */
  state: string;
  /** The PKCE code verifier whose challenge was sent to GitHub. */
  verifier: string;
  /** The already-cleaned path to return to afterwards. */
  returnTo: string;
};

// The `__Host-` prefix makes browsers refuse the cookie unless it is Secure, has path `/` and no
// Domain, so no other host can set or shadow it. Browsers treat http://localhost as secure, so
// this works in local development too.
/** Name of the session cookie. */
export const SESSION_COOKIE = "__Host-planshelf-session";
/** Name of the cookie that holds a sign-in in progress. */
export const LOGIN_COOKIE = "__Host-planshelf-login";

/** A session lasts as long as GitHub's user access tokens: 8 hours. */
export const SESSION_TTL_SECONDS = 8 * 60 * 60;
/** However often the token is refreshed, a session ends 7 days after sign-in. */
export const MAX_SESSION_AGE_SECONDS = 7 * 24 * 60 * 60;
/** A sign-in that has not come back from GitHub within 10 minutes has to start again. */
export const LOGIN_TTL_SECONDS = 10 * 60;

// iron-session sets the cookie's Max-Age to the seal's lifetime minus 60 seconds, so a lifetime
// at or below that would give a cookie that expires immediately.
const MIN_TTL_SECONDS = 61;

/** Attributes shared by both cookies. `SameSite=Lax` lets the cookie through on GitHub's redirect back. */
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

/**
 * How long a session sealed now may last: the usual 8 hours, cut short so it never runs past 7
 * days from sign-in.
 * @param signedInAt - When the user signed in, in milliseconds since the epoch.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The lifetime in seconds, or 0 when the 7-day cap is reached and the session must end.
 * @example
 * sessionTtlSeconds(Date.now()); // 28800
 */
export const sessionTtlSeconds = (signedInAt: number, now: number = Date.now()): number => {
  const remaining = Math.floor((signedInAt - now) / 1000) + MAX_SESSION_AGE_SECONDS;
  const ttl = Math.min(SESSION_TTL_SECONDS, remaining);
  return ttl < MIN_TTL_SECONDS ? 0 : ttl;
};

/**
 * Checks whether a signed-in session can no longer be used as it stands: it has reached the
 * 7-day cap, or its access token has already expired.
 * @param session - A complete signed-in session.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns Whether the session has run out.
 */
export const hasSessionExpired = (session: SessionData, now: number = Date.now()): boolean =>
  sessionTtlSeconds(session.signedInAt, now) === 0 ||
  (session.accessTokenExpiresAt !== undefined && session.accessTokenExpiresAt <= now);

/**
 * iron-session options for the session cookie.
 * @param config - The checked configuration.
 * @param ttl - The seal's lifetime in seconds. Must be above 0, since 0 means "never expires".
 * @returns Options for `getIronSession`.
 */
export const sessionOptions = (
  config: AuthConfig,
  ttl: number = SESSION_TTL_SECONDS,
): SessionOptions => {
  if (ttl <= 0) {
    throw new Error("A session needs a lifetime above zero.");
  }
  return { cookieName: SESSION_COOKIE, password: config.sessionSecret, ttl, cookieOptions };
};

/**
 * iron-session options for the cookie that holds a sign-in in progress.
 * @param config - The checked configuration.
 * @returns Options for `getIronSession`.
 */
export const loginOptions = (config: AuthConfig): SessionOptions => ({
  cookieName: LOGIN_COOKIE,
  password: config.sessionSecret,
  ttl: LOGIN_TTL_SECONDS,
  cookieOptions,
});

/**
 * Checks that an unsealed session has every field a signed-in session needs. Both cookies share
 * one key, so this is also what stops a sign-in cookie pasted into the session cookie from
 * counting as a session.
 * @param data - The unsealed session, possibly empty.
 * @returns Whether it is a complete signed-in session.
 */
export const isSignedInSession = (data: Partial<SessionData>): data is SessionData =>
  Number.isSafeInteger(data.userId) &&
  typeof data.login === "string" &&
  typeof data.accessToken === "string" &&
  data.accessToken !== "" &&
  typeof data.signedInAt === "number";
