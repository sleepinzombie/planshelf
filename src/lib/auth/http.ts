/**
 * @file Small helpers for the responses the auth routes send, and the same-origin check that
 * guards sign-out against cross-site requests.
 */

/** No response that depends on who is signed in may be stored by a browser or shared cache. */
export const NO_STORE = "private, no-store";

/**
 * A plain-text response that is never cached.
 * @param status - HTTP status.
 * @param message - Text shown to the user. Never include secrets or GitHub's raw responses.
 * @param headers - Headers already holding any cookies to set.
 * @returns The response.
 */
export const textResponse = (
  status: number,
  message: string,
  headers = new Headers(),
): Response => {
  headers.set("Content-Type", "text/plain; charset=utf-8");
  headers.set("Cache-Control", NO_STORE);
  return new Response(message, { status, headers });
};

/**
 * A `303 See Other` redirect that is never cached, so the browser follows it with a GET.
 * @param location - Absolute URL to send the browser to.
 * @param headers - Headers already holding any cookies to set.
 * @returns The response.
 */
export const redirectResponse = (location: string, headers = new Headers()): Response => {
  headers.set("Location", location);
  headers.set("Cache-Control", NO_STORE);
  return new Response(null, { status: 303, headers });
};

/**
 * Checks that a state-changing request came from the app's own pages.
 *
 * The `Origin` header is the main check. Browsers send `Origin: null` instead of the real
 * origin on a form POST when the page's referrer policy is `no-referrer`, so in that one case
 * the request is accepted only if the browser also marks it `Sec-Fetch-Site: same-origin`,
 * which a page on another site cannot fake.
 * @param request - The incoming request.
 * @param appOrigin - The app's own origin.
 * @returns Whether the request is same-origin.
 */
export const isSameOriginRequest = (request: Request, appOrigin: string): boolean => {
  const origin = request.headers.get("origin");
  if (origin === appOrigin) {
    return true;
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  return (origin === null || origin === "null") && fetchSite === "same-origin";
};
