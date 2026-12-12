/**
 * @file Whether the sidebar is collapsed to a rail of icons. The choice lives in a plain cookie that
 * the server reads, so the first response already has the right width and nothing jumps. No cookie
 * means the sidebar is open. The cookie holds no secret.
 */

/** The cookie that stores the choice. */
export const SIDEBAR_COOKIE = "planshelf-sidebar";

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Reads the stored value.
 * @param value - The cookie's value, if it has one.
 * @returns Whether the sidebar is collapsed. Anything but the stored word means it is open.
 * @example
 * isCollapsed("collapsed"); // true
 * isCollapsed(undefined); // false
 */
export const isCollapsed = (value: string | undefined): boolean => value === "collapsed";

/**
 * Builds the cookie that stores the choice, for the browser to set. Opening the sidebar removes
 * the cookie, since open is what no cookie means.
 * @param collapsed - Whether the sidebar is now collapsed.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The text for `document.cookie`.
 * @example
 * sidebarCookie(true, false); // "planshelf-sidebar=collapsed; Path=/; Max-Age=31536000; SameSite=Lax"
 */
export const sidebarCookie = (collapsed: boolean, secure: boolean): string =>
  `${SIDEBAR_COOKIE}=${collapsed ? "collapsed" : ""}; Path=/; Max-Age=${collapsed ? ONE_YEAR : 0}; SameSite=Lax${secure ? "; Secure" : ""}`;
