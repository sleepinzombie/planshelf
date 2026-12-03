/**
 * @file The request gate. Next.js runs it before every request except sign-in itself, static
 * build files, image optimisation, `favicon.ico` and `robots.txt` (see `config.matcher`).
 *
 * A request with a usable session goes on, after the access token is refreshed if it is about
 * to expire. Without one, a page request is redirected to sign-in with a `returnTo` pointing
 * back at it, and a request under `/api` gets a 401. A user outside the allowlist gets a 403
 * and loses the session. None of these responses carry any page content. Pages and route
 * handlers check again with `requireUser()`, so this is not the only line of defence.
 */

import type { CookieJar } from "iron-session";
import { NextResponse, type NextRequest } from "next/server";

import { getAuthConfig, type AuthConfig } from "@/lib/auth/config";
import { checkSession } from "@/lib/auth/gate";
import { NO_STORE } from "@/lib/auth/http";
import { SIGN_IN_PATH, safeReturnTo } from "@/lib/auth/return-to";

/** A cookie the gate wants the response to set or clear, as iron-session hands it over. */
type CookieWrite = Parameters<CookieJar["write"]>;

/**
 * Reads the sign-in configuration, or reports that this deployment has none, as on a preview of
 * a branch that has no environment variables.
 * @returns The checked configuration, or null when it is missing or invalid.
 */
const readConfig = (): AuthConfig | null => {
  try {
    return getAuthConfig();
  } catch {
    return null;
  }
};

/**
 * A cookie jar over the incoming request. Writes are collected for the response, and also
 * applied to the request's own cookies so that a refreshed session is what the page rendering
 * this same request reads.
 * @param request - The incoming request.
 * @param writes - Collects the cookies to set on the response.
 * @returns The jar for iron-session.
 */
const requestJar = (request: NextRequest, writes: CookieWrite[]): CookieJar => ({
  /**
   * Reads a cookie from the request.
   * @param name - The cookie name.
   * @returns Its value, or undefined.
   */
  read: (name) => request.cookies.get(name)?.value,
  /**
   * Lists the request's cookies, which iron-session needs to find a session split into chunks.
   * @returns The cookie names.
   */
  names: () => request.cookies.getAll().map((cookie) => cookie.name),
  /**
   * Records a cookie for the response and applies it to the request. An empty value clears it.
   * @param name - The cookie name.
   * @param value - The sealed value, or an empty string to clear it.
   * @param options - The cookie's attributes.
   */
  write: (name, value, options) => {
    writes.push([name, value, options]);
    if (value === "") {
      request.cookies.delete(name);
    } else {
      request.cookies.set(name, value);
    }
  },
});

/**
 * Sets the collected cookies on a response.
 * @param response - The response to send.
 * @param writes - The cookies the gate wrote.
 * @returns The same response.
 */
const withCookies = (response: NextResponse, writes: CookieWrite[]): NextResponse => {
  for (const [name, value, options] of writes) {
    response.cookies.set(name, value, options);
  }
  return response;
};

/**
 * A plain-text refusal that is never cached.
 * @param status - HTTP status.
 * @param message - Text shown to the user.
 * @param writes - The cookies the gate wrote, such as a cleared session.
 * @returns The response.
 */
const refuse = (status: number, message: string, writes: CookieWrite[]): NextResponse =>
  withCookies(
    new NextResponse(message, {
      status,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": NO_STORE },
    }),
    writes,
  );

/**
 * A `303 See Other` redirect to sign-in that returns to the requested page afterwards.
 * @param request - The incoming request.
 * @param appOrigin - The app's own origin.
 * @param writes - The cookies the gate wrote, such as a cleared session.
 * @returns The response.
 */
const redirectToSignIn = (
  request: NextRequest,
  appOrigin: string,
  writes: CookieWrite[],
): NextResponse => {
  const url = new URL(SIGN_IN_PATH, appOrigin);
  url.searchParams.set(
    "returnTo",
    safeReturnTo(`${request.nextUrl.pathname}${request.nextUrl.search}`),
  );
  return withCookies(
    new NextResponse(null, {
      status: 303,
      headers: { Location: url.toString(), "Cache-Control": NO_STORE },
    }),
    writes,
  );
};

/**
 * Whether a path is an API route, which answers 401 rather than redirecting to sign-in.
 * @param pathname - The request path.
 * @returns Whether it is `/api` or under it.
 */
const isApiPath = (pathname: string): boolean =>
  pathname === "/api" || pathname.startsWith("/api/");

/**
 * Lets a request through, refuses it, or sends it to sign-in.
 * @param request - The incoming request.
 * @returns The response, or a pass-through to the page or route handler.
 */
export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  const authConfig = readConfig();
  if (!authConfig) {
    return refuse(503, "Sign-in is not set up on this deployment.", []);
  }

  const writes: CookieWrite[] = [];
  const outcome = await checkSession(requestJar(request, writes), authConfig);

  if (outcome === "allowed") {
    // Forwarding the request headers carries a refreshed session cookie to the page rendering
    // this request. Without a refresh there is nothing to forward.
    const response =
      writes.length > 0
        ? NextResponse.next({ request: { headers: request.headers } })
        : NextResponse.next();
    return withCookies(response, writes);
  }
  if (outcome === "forbidden") {
    return refuse(403, "This GitHub account is not allowed to use Planshelf.", writes);
  }
  if (isApiPath(request.nextUrl.pathname)) {
    return refuse(401, "Sign in to use Planshelf.", writes);
  }
  return redirectToSignIn(request, authConfig.appOrigin, writes);
};

export const config = {
  // Every path except sign-in, static build files, image optimisation and the two public files.
  // The lookaheads are anchored so that, say, `/favicon.ico.html` or `/authors` still goes
  // through the gate. Next.js needs this to be a literal it can read at build time.
  matcher: ["/((?!auth/|_next/static/|_next/image$|favicon\\.ico$|robots\\.txt$).*)"],
};
