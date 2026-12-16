/**
 * @file `POST /theme`: stores the colour scheme choice in a cookie and goes back to the page the
 * button was on. Only POST is exported, so any other method gets a 405, and the request must come
 * from the app's own origin. The request gate has already checked the session. The page to return
 * to is cleaned by `safeReturnTo`, so it can only point back into the app.
 */

import { getAuthConfig } from "@/lib/auth/config";
import { isSameOriginRequest, redirectResponse, textResponse } from "@/lib/auth/http";
import { safeReturnTo } from "@/lib/auth/return-to";
import { parseChoice, themeCookie } from "@/lib/preferences/theme";

export const dynamic = "force-dynamic";

/**
 * Stores the choice.
 * @param request - The incoming request, a form post with `theme` and `returnTo` fields.
 * @returns A redirect back into the app, a 400 for an unknown choice or a 403 for a cross-site request.
 */
export const POST = async (request: Request): Promise<Response> => {
  const config = getAuthConfig();
  if (!isSameOriginRequest(request, config.appOrigin)) {
    return textResponse(403, "The theme must be changed from Planshelf itself.");
  }
  const form = await request.formData();
  const choice = parseChoice(form.get("theme"));
  if (choice === null) {
    return textResponse(400, "Unknown theme.");
  }
  const returnTo = form.get("returnTo");

  const headers = new Headers();
  headers.append("Set-Cookie", themeCookie(choice, config.appOrigin.startsWith("https://")));
  return redirectResponse(
    `${config.appOrigin}${safeReturnTo(typeof returnTo === "string" ? returnTo : null)}`,
    headers,
  );
};
