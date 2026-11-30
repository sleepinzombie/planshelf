/**
 * @file `GET /auth/login`: starts sign-in with GitHub.
 *
 * It creates a random `state` and a PKCE verifier, seals them with the cleaned `returnTo` into
 * a short-lived cookie, and redirects to GitHub with the S256 challenge. The verifier itself
 * never leaves the server side of the flow.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { authorizeUrl } from "@/lib/auth/github";
import { redirectResponse } from "@/lib/auth/http";
import { createCodeChallenge, createCodeVerifier, createState } from "@/lib/auth/pkce";
import { safeReturnTo } from "@/lib/auth/return-to";
import { loginOptions, type LoginAttempt } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Starts a sign-in and sends the browser to GitHub.
 * @param request - The incoming request, with an optional `returnTo` query parameter.
 * @returns A redirect to GitHub's authorisation page.
 */
export const GET = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  const state = createState();
  const verifier = createCodeVerifier();
  const returnTo = safeReturnTo(new URL(request.url).searchParams.get("returnTo"));

  const headers = new Headers();
  const attempt = await getIronSession<LoginAttempt>(
    webCookies(request, headers),
    loginOptions(config),
  );
  attempt.state = state;
  attempt.verifier = verifier;
  attempt.returnTo = returnTo;
  await attempt.save();

  return redirectResponse(
    authorizeUrl(config, { state, codeChallenge: createCodeChallenge(verifier) }),
    headers,
  );
};
