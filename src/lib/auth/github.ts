/**
 * @file The GitHub calls sign-in makes: building the authorisation URL, swapping the code for
 * tokens, refreshing them, reading the signed-in user, and revoking a token.
 *
 * Failures are logged with a fixed message and, at most, an HTTP status or GitHub's error code.
 * Tokens, codes and response bodies are never logged.
 */

import "server-only";

import { callbackUrl, type AuthConfig } from "./config";

const OAUTH_BASE = "https://github.com/login/oauth";
const API_BASE = "https://api.github.com";
const API_VERSION = "2026-03-10";
const TIMEOUT_MS = 10_000;
const USER_AGENT = "Planshelf";

/** The tokens GitHub returns for a signed-in user. */
export type TokenSet = {
  /** The user access token. */
  accessToken: string;
  /** When the access token expires, in milliseconds since the epoch. */
  accessTokenExpiresAt?: number;
  /** The refresh token, when the app issues expiring tokens. */
  refreshToken?: string;
  /** When the refresh token expires, in milliseconds since the epoch. */
  refreshTokenExpiresAt?: number;
};

/** The parts of the GitHub user that sign-in needs. */
export type GitHubUser = {
  /** The numeric user ID. */
  id: number;
  /** The login. */
  login: string;
};

/**
 * Logs a failed GitHub call without anything secret in it.
 * @param step - Which call failed.
 * @param detail - An HTTP status or GitHub error code, if there is one.
 */
const logFailure = (step: string, detail?: string | number): void => {
  console.error(`Sign-in: ${step} failed${detail === undefined ? "" : ` (${detail})`}.`);
};

/**
 * Keeps only a safe error code from GitHub's token endpoint, such as `bad_verification_code`.
 * @param value - The `error` field of the response.
 * @returns The code, or `"unknown"` if it is not a plain code.
 */
const errorCode = (value: unknown): string =>
  typeof value === "string" && /^[a-z_]{1,64}$/.test(value) ? value : "unknown";

/**
 * Turns a lifetime in seconds into an expiry time.
 * @param seconds - The lifetime GitHub reported, if any.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The expiry in milliseconds since the epoch, or undefined when there is none.
 */
const expiresAt = (seconds: unknown, now: number): number | undefined =>
  typeof seconds === "number" && seconds > 0 ? now + seconds * 1000 : undefined;

/**
 * Builds the URL that sends the browser to GitHub to authorise the app.
 * @param config - The checked configuration.
 * @param params - The request's `state` and PKCE challenge.
 * @param params.state - The random `state` value.
 * @param params.codeChallenge - The S256 challenge derived from the verifier.
 * @returns The absolute authorisation URL.
 */
export const authorizeUrl = (
  config: AuthConfig,
  { state, codeChallenge }: { state: string; codeChallenge: string },
): string => {
  const url = new URL(`${OAUTH_BASE}/authorize`);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: callbackUrl(config),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    allow_signup: "false",
  }).toString();
  return url.toString();
};

/**
 * Asks GitHub's token endpoint for a new set of tokens. The code exchange and the refresh both
 * go through here, and differ only in the grant they send.
 * @param config - The checked configuration, whose client ID and secret authenticate the call.
 * @param grant - The grant-specific fields, such as the code and verifier, or the refresh token.
 * @param step - Names the call in the failure log.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The tokens, or null when GitHub refused or could not be reached.
 */
const requestTokens = async (
  config: AuthConfig,
  grant: Record<string, string>,
  step: string,
  now: number,
): Promise<TokenSet | null> => {
  try {
    const response = await fetch(`${OAUTH_BASE}/access_token`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": USER_AGENT,
      },
      body: JSON.stringify({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        ...grant,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure(step, response.status);
      return null;
    }
    // GitHub reports a refused code or refresh token with a 200 status and an `error` field.
    const body = (await response.json()) as Record<string, unknown>;
    if (typeof body.access_token !== "string" || body.access_token === "") {
      logFailure(step, errorCode(body.error));
      return null;
    }
    return {
      accessToken: body.access_token,
      accessTokenExpiresAt: expiresAt(body.expires_in, now),
      refreshToken: typeof body.refresh_token === "string" ? body.refresh_token : undefined,
      refreshTokenExpiresAt: expiresAt(body.refresh_token_expires_in, now),
    };
  } catch {
    logFailure(step);
    return null;
  }
};

/**
 * Swaps the authorisation code for tokens, proving with the PKCE verifier that this server
 * started the flow.
 * @param config - The checked configuration.
 * @param code - The code GitHub sent to the callback.
 * @param codeVerifier - The verifier whose challenge went to GitHub.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The tokens, or null when GitHub refused or could not be reached.
 */
export const exchangeCode = (
  config: AuthConfig,
  code: string,
  codeVerifier: string,
  now: number = Date.now(),
): Promise<TokenSet | null> =>
  requestTokens(
    config,
    { code, redirect_uri: callbackUrl(config), code_verifier: codeVerifier },
    "token exchange",
    now,
  );

/**
 * Swaps a refresh token for a new access token. GitHub refresh tokens are single use: the
 * response carries a new refresh token, and the one sent here stops working.
 * @param config - The checked configuration.
 * @param refreshToken - The refresh token from the session.
 * @param now - The current time, in milliseconds since the epoch.
 * @returns The new tokens, or null when GitHub refused or could not be reached.
 */
export const refreshTokens = (
  config: AuthConfig,
  refreshToken: string,
  now: number = Date.now(),
): Promise<TokenSet | null> =>
  requestTokens(
    config,
    { grant_type: "refresh_token", refresh_token: refreshToken },
    "token refresh",
    now,
  );

/**
 * Reads the user an access token belongs to.
 * @param accessToken - The user access token.
 * @returns The user's numeric ID and login, or null when GitHub refused or could not be reached.
 */
export const fetchUser = async (accessToken: string): Promise<GitHubUser | null> => {
  try {
    const response = await fetch(`${API_BASE}/user`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": USER_AGENT,
        "X-GitHub-Api-Version": API_VERSION,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      logFailure("reading the user", response.status);
      return null;
    }
    const body = (await response.json()) as Record<string, unknown>;
    if (!Number.isSafeInteger(body.id) || typeof body.login !== "string") {
      logFailure("reading the user", "unexpected response");
      return null;
    }
    return { id: body.id as number, login: body.login };
  } catch {
    logFailure("reading the user");
    return null;
  }
};

/**
 * Revokes a user access token, so it stops working even if it was copied somewhere. This ends
 * only that token: the user's authorisation of the app stays, so signing in again does not ask
 * them to approve the app a second time.
 * @param config - The checked configuration, whose client ID and secret authenticate the call.
 * @param accessToken - The token to revoke.
 * @returns Whether GitHub confirmed the token is gone.
 */
export const revokeToken = async (config: AuthConfig, accessToken: string): Promise<boolean> => {
  try {
    const credentials = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
    const response = await fetch(
      `${API_BASE}/applications/${encodeURIComponent(config.clientId)}/token`,
      {
        method: "DELETE",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/json",
          "User-Agent": USER_AGENT,
          "X-GitHub-Api-Version": API_VERSION,
        },
        body: JSON.stringify({ access_token: accessToken }),
        cache: "no-store",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    // 404 means the token was already invalid, which is the outcome revoking is for.
    if (response.status === 204 || response.status === 404) {
      return true;
    }
    logFailure("revoking the token", response.status);
    return false;
  } catch {
    logFailure("revoking the token");
    return false;
  }
};
