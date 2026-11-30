/**
 * @file Reads and checks the environment variables that sign-in depends on.
 *
 * The values are read when a request needs them rather than when the module loads, so the
 * build and the tests run without them. A missing or malformed value throws an error that
 * names the variable but never repeats its value.
 */

import "server-only";

/** Everything the sign-in flow needs from the environment, already checked. */
export type AuthConfig = {
  /** The GitHub App's client ID. */
  clientId: string;
  /** The GitHub App's client secret. */
  clientSecret: string;
  /** The key that seals the session and sign-in cookies. */
  sessionSecret: string;
  /** Numeric GitHub user IDs allowed to sign in. */
  allowedUserIds: ReadonlySet<number>;
  /** The origin the app is served from, such as `https://example.com`, with no trailing slash. */
  appOrigin: string;
};

/** Environment variables by name, as in `process.env`. */
type Env = Record<string, string | undefined>;

/** iron-session refuses shorter passwords, so the check happens here with a clearer message. */
const MIN_SESSION_SECRET_LENGTH = 32;

/**
 * Reads one required variable.
 * @param env - Environment to read.
 * @param name - Variable name.
 * @returns The trimmed value.
 */
const required = (env: Env, name: string): string => {
  const value = env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is not set.`);
  }
  return value;
};

/**
 * Parses the allowlist of numeric GitHub user IDs. Any entry that is not a plain positive
 * number makes the whole list invalid, so a typo cannot quietly let nobody, or the wrong
 * person, in.
 * @param raw - Comma-separated user IDs, such as `"123, 456"`.
 * @returns The set of allowed IDs.
 * @example
 * parseAllowlist("123, 456"); // Set { 123, 456 }
 */
export const parseAllowlist = (raw: string): ReadonlySet<number> => {
  const entries = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
  if (entries.length === 0 || entries.some((entry) => !/^[1-9]\d*$/.test(entry))) {
    throw new Error("ALLOWED_GITHUB_USER_IDS must be numeric GitHub user IDs separated by commas.");
  }
  return new Set(entries.map(Number));
};

/**
 * Checks the app origin. Production and Preview must use HTTPS; plain HTTP is accepted only
 * for local development on the loopback address.
 * @param raw - The configured origin, such as `https://example.com`.
 * @returns The normalised origin, with no path or trailing slash.
 * @example
 * parseAppOrigin("http://localhost:3000/"); // "http://localhost:3000"
 */
export const parseAppOrigin = (raw: string): string => {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("APP_ORIGIN must be an absolute URL.");
  }
  const isLoopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const schemeAllowed = url.protocol === "https:" || (url.protocol === "http:" && isLoopback);
  const originOnly = url.pathname === "/" && !url.search && !url.hash && !url.username;
  if (!schemeAllowed || !originOnly) {
    throw new Error("APP_ORIGIN must be an HTTPS origin, or http://localhost, with no path.");
  }
  return url.origin;
};

/**
 * Reads and checks every sign-in variable.
 * @param env - Environment to read. Defaults to `process.env`.
 * @returns The checked configuration.
 */
export const getAuthConfig = (env: Env = process.env): AuthConfig => {
  const sessionSecret = required(env, "SESSION_SECRET");
  if (sessionSecret.length < MIN_SESSION_SECRET_LENGTH) {
    throw new Error(`SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH} characters.`);
  }
  return {
    clientId: required(env, "GITHUB_APP_CLIENT_ID"),
    clientSecret: required(env, "GITHUB_APP_CLIENT_SECRET"),
    sessionSecret,
    allowedUserIds: parseAllowlist(required(env, "ALLOWED_GITHUB_USER_IDS")),
    appOrigin: parseAppOrigin(required(env, "APP_ORIGIN")),
  };
};

/**
 * The callback URL registered on the GitHub App for this origin.
 * @param config - The checked configuration.
 * @returns The absolute callback URL.
 */
export const callbackUrl = (config: AuthConfig): string => `${config.appOrigin}/auth/callback`;
