/**
 * @file Whether choosing a row of the list shows a preview beside it. The choice lives in a plain
 * cookie that the server reads, so the first response already has the preview or leaves it out. No
 * cookie means the preview is on. The cookie holds no secret.
 */

/** The cookie that stores the choice. */
export const PREVIEW_COOKIE = "planshelf-preview";

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Reads the stored value.
 * @param value - The cookie's value, if it has one.
 * @returns Whether the preview is on. Anything but the stored word means it is.
 * @example
 * isPreviewOn(undefined); // true
 * isPreviewOn("off"); // false
 */
export const isPreviewOn = (value: string | undefined): boolean => value !== "off";

/**
 * Builds the cookie that stores the choice, for the browser to set. Turning the preview on removes
 * the cookie, since on is what no cookie means.
 * @param on - Whether the preview is now on.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The text for `document.cookie`.
 * @example
 * previewCookie(false, false); // "planshelf-preview=off; Path=/; Max-Age=31536000; SameSite=Lax"
 */
export const previewCookie = (on: boolean, secure: boolean): string =>
  `${PREVIEW_COOKIE}=${on ? "" : "off"}; Path=/; Max-Age=${on ? 0 : ONE_YEAR}; SameSite=Lax${secure ? "; Secure" : ""}`;
