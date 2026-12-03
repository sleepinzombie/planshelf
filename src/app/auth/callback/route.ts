/**
 * @file `GET /auth/callback`: where GitHub sends the browser back after authorisation.
 *
 * It checks `state` against the sealed sign-in cookie in constant time, swaps the code for
 * tokens with the PKCE verifier, reads the user, and checks their numeric ID against the
 * allowlist. Only then does it create the session. Someone outside the allowlist has their new
 * token revoked straight away and gets a 403 with no session.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { exchangeCode, fetchUser, revokeToken } from "@/lib/auth/github";
import { redirectResponse, textResponse } from "@/lib/auth/http";
import { statesMatch } from "@/lib/auth/pkce";
import { safeReturnTo } from "@/lib/auth/return-to";
import {
  loginOptions,
  sessionOptions,
  type LoginAttempt,
  type SessionData,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const RETRY = "Go to /auth/login to try again.";

/**
 * Finishes a sign-in.
 * @param request - The incoming request, with GitHub's `code` and `state`, or an `error`.
 * @returns A redirect to the page sign-in started from, or a plain-text error.
 */
export const GET = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  const headers = new Headers();
  const cookies = webCookies(request, headers);

  // The sign-in cookie is single-use: it is cleared whatever happens next.
  const attempt = await getIronSession<LoginAttempt>(cookies, loginOptions(config));
  const { state: expectedState, verifier, returnTo } = attempt;
  attempt.destroy();

  // Failures before a new account is known leave any existing session alone, so a link to
  // this route from another site cannot sign anyone out.
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  if (params.has("error")) {
    return textResponse(400, `Sign-in was cancelled. ${RETRY}`, headers);
  }
  if (!expectedState || !verifier || !code || !statesMatch(expectedState, params.get("state"))) {
    return textResponse(
      400,
      `Sign-in failed: the request could not be verified. ${RETRY}`,
      headers,
    );
  }

  const tokens = await exchangeCode(config, code, verifier);
  if (!tokens) {
    return textResponse(502, `Sign-in failed: GitHub did not complete it. ${RETRY}`, headers);
  }

  const user = await fetchUser(tokens.accessToken);
  if (!user) {
    await revokeToken(config, tokens.accessToken);
    return textResponse(
      502,
      `Sign-in failed: GitHub did not return the account. ${RETRY}`,
      headers,
    );
  }

  const session = await getIronSession<SessionData>(cookies, sessionOptions(config));
  // A session this browser already had is replaced or ended below, so its token goes too.
  const previousToken = session.accessToken;
  if (previousToken && previousToken !== tokens.accessToken) {
    await revokeToken(config, previousToken);
  }
  if (!config.allowedUserIds.has(user.id)) {
    // Someone signed in to GitHub as a different account: whatever session this browser had,
    // it ends here too.
    await revokeToken(config, tokens.accessToken);
    session.destroy();
    return textResponse(403, "This GitHub account is not allowed to use Planshelf.", headers);
  }

  // Every field is set, including the optional ones, so nothing from an earlier session in
  // this browser carries over.
  session.userId = user.id;
  session.login = user.login;
  session.accessToken = tokens.accessToken;
  session.accessTokenExpiresAt = tokens.accessTokenExpiresAt;
  session.refreshToken = tokens.refreshToken;
  session.refreshTokenExpiresAt = tokens.refreshTokenExpiresAt;
  session.signedInAt = Date.now();
  await session.save();

  return redirectResponse(`${config.appOrigin}${safeReturnTo(returnTo)}`, headers);
};
