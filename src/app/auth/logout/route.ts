/**
 * @file `POST /auth/logout`: signs out.
 *
 * Only POST is exported, so any other method gets a 405, and the request must come from the
 * app's own origin. The access token is revoked on GitHub before the session cookie is
 * cleared, so a copy of the token stops working too. It then lands on `/auth/signed-out`
 * rather than the home page, which the request gate would send straight back through sign-in.
 */

import { getIronSession, webCookies } from "iron-session";

import { getAuthConfig } from "@/lib/auth/config";
import { revokeToken } from "@/lib/auth/github";
import {
  isSameOriginRequest,
  redirectResponse,
  textResponse,
} from "@/lib/auth/http";
import { sessionOptions, type SessionData } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Signs the current user out.
 * @param request - The incoming request.
 * @returns A redirect to the signed-out page, or a 403 for a cross-site request.
 */
export const POST = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  if (!isSameOriginRequest(request, config.appOrigin)) {
    return textResponse(403, "Sign-out must come from Planshelf itself.");
  }

  const headers = new Headers();
  const session = await getIronSession<SessionData>(
    webCookies(request, headers),
    sessionOptions(config),
  );
  if (typeof session.accessToken === "string" && session.accessToken !== "") {
    // A failed revocation is logged but does not keep the session alive: the cookie still goes,
    // and the token expires on its own within 8 hours.
    await revokeToken(config, session.accessToken);
  }
  session.destroy();

  return redirectResponse(`${config.appOrigin}/auth/signed-out`, headers);
};
