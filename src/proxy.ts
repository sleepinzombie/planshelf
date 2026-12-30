/**
 * @file The request gate and the per-request Content Security Policy. Next.js runs it before
 * every request except static build files, image optimisation, `favicon.ico` and `robots.txt`
 * (see `config.matcher`). Every response it handles carries a policy with a fresh nonce.
 *
 * Under `/auth/` the session check is skipped, so sign-in can work. Anywhere else, a request
 * with a usable session goes on, after the access token is refreshed if it is about
 * to expire. Without one, a page request is redirected to sign-in with a `returnTo` pointing
 * back at it, and a request under `/api` gets a 401. A user outside the allowlist gets a 403
 * and loses the session. None of these responses carry any page content.
 *
 * The one exception is the public home page. When the deployment turns it on, a request for `/`
 * without a session is answered with that page, which holds nothing private. Pages and route
 * handlers check again with `requireUser()`, so this is not the only line of defence.
 */

import type { CookieJar } from "iron-session";
import { NextResponse, type NextRequest } from "next/server";

import { getAuthConfig, type AuthConfig } from "@/lib/auth/config";
import { checkSession } from "@/lib/auth/gate";
import { NO_STORE } from "@/lib/auth/http";
import { SIGN_IN_PATH, safeReturnTo } from "@/lib/auth/return-to";
import { FILES_PREFIX } from "@/lib/navigation/hrefs";
import { MEDIA_POLICY, contentSecurityPolicy, createNonce } from "@/lib/security/csp";
import { isPublicSiteOn } from "@/lib/site/public-site";

/** The route that holds the public home page. It is only ever shown at `/`. */
const PUBLIC_PAGE_PATH = "/welcome";

/**
 * What search engines may do with the public home page. Every other response keeps the
 * `noindex, nofollow` that `next.config.ts` puts on all of them, which this one replaces.
 */
const PUBLIC_PAGE_ROBOTS = "index, follow";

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
 * Whether a path belongs to sign-in itself, which has to work without a session.
 * @param pathname - The request path.
 * @returns Whether it is under `/auth/`.
 */
const isAuthPath = (pathname: string): boolean => pathname.startsWith("/auth/");

/**
 * Lets a request through to the page or route handler, handing it the policy so Next.js can
 * put the request's nonce on the scripts and styles it renders. Passing the request headers
 * on also carries a refreshed session cookie to the page rendering this same request.
 * @param request - The incoming request.
 * @param policy - The Content Security Policy for this request.
 * @param writes - The cookies the gate wrote.
 * @returns The pass-through response.
 */
const passThrough = (request: NextRequest, policy: string, writes: CookieWrite[]): NextResponse => {
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  return withCookies(NextResponse.next({ request: { headers } }), writes);
};

/**
 * Whether a request without a session is answered with the public home page: a request to see
 * `/`, on a deployment that has the page on. Anything that would change something, such as a
 * server action, still goes to sign-in.
 * @param request - The incoming request.
 * @returns Whether to show the page.
 */
const wantsPublicPage = (request: NextRequest): boolean =>
  request.nextUrl.pathname === "/" &&
  (request.method === "GET" || request.method === "HEAD") &&
  isPublicSiteOn();

/**
 * Answers `/` with the public home page, without changing the address.
 * @param request - The incoming request.
 * @param policy - The Content Security Policy for this request.
 * @param writes - The cookies the gate wrote, such as a cleared session.
 * @returns The rewrite to the page's route.
 */
const showPublicPage = (
  request: NextRequest,
  policy: string,
  writes: CookieWrite[],
): NextResponse => {
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const url = new URL(PUBLIC_PAGE_PATH, request.url);
  const response = NextResponse.rewrite(url, { request: { headers } });
  response.headers.set("X-Robots-Tag", PUBLIC_PAGE_ROBOTS);
  return withCookies(response, writes);
};

/**
 * Applies the session rules to one request.
 * @param request - The incoming request.
 * @param policy - The Content Security Policy for this request.
 * @returns The response, or a pass-through to the page or route handler.
 */
const gate = async (request: NextRequest, policy: string): Promise<NextResponse> => {
  // Sign-in has to work without a session, and its routes fail loudly on their own when the
  // configuration is missing, so they are let through without the session check.
  if (isAuthPath(request.nextUrl.pathname)) {
    return passThrough(request, policy, []);
  }

  // The public page has one address, `/`, so asking for its route by name goes there.
  if (request.nextUrl.pathname === PUBLIC_PAGE_PATH) {
    return new NextResponse(null, {
      status: 307,
      headers: { Location: new URL("/", request.url).toString(), "Cache-Control": NO_STORE },
    });
  }

  const authConfig = readConfig();
  if (!authConfig) {
    return refuse(503, "Sign-in is not set up on this deployment.", []);
  }

  const writes: CookieWrite[] = [];
  const outcome = await checkSession(requestJar(request, writes), authConfig);

  if (outcome === "allowed") {
    return passThrough(request, policy, writes);
  }
  if (outcome === "forbidden") {
    return refuse(403, "This GitHub account is not allowed to use Planshelf.", writes);
  }
  if (isApiPath(request.nextUrl.pathname)) {
    return refuse(401, "Sign in to use Planshelf.", writes);
  }
  if (wantsPublicPage(request)) {
    return showPublicPage(request, policy, writes);
  }
  return redirectToSignIn(request, authConfig.appOrigin, writes);
};

/**
 * Runs the session rules and sends the request's Content Security Policy with whatever they
 * decide, including refusals and redirects.
 * @param request - The incoming request.
 * @returns The response, or a pass-through to the page or route handler.
 */
export const proxy = async (request: NextRequest): Promise<NextResponse> => {
  // Images from the repository get a policy of their own, which has no nonce because they have no
  // scripts to allow.
  const policy = request.nextUrl.pathname.startsWith(FILES_PREFIX)
    ? MEDIA_POLICY
    : contentSecurityPolicy(createNonce(), process.env.NODE_ENV === "development");
  const response = await gate(request, policy);
  response.headers.set("Content-Security-Policy", policy);
  return response;
};

export const config = {
  // Every path except static build files, image optimisation and the two public files. The
  // lookaheads are anchored so that, say, `/favicon.ico.html` still goes through. Next.js needs
  // this to be a literal it can read at build time. Sign-in is not excluded: it skips the
  // session check inside the proxy but still gets the Content Security Policy.
  matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$|robots\\.txt$).*)"],
};
