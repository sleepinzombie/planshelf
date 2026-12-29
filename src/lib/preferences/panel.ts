/**
 * @file How wide the panel beside a document is. The choice lives in a plain cookie that the server
 * reads, so the first response already has the right width and nothing jumps. No cookie means the
 * usual width. The cookie holds no secret.
 */

/** The cookie that stores the width. */
export const PANEL_COOKIE = "planshelf-panel";

/** The width without a choice, in pixels. */
export const PANEL_WIDTH = 288;

/** The narrowest the panel can be, in pixels. Its details still fit in two columns. */
export const PANEL_MIN = 224;

/** The widest the panel can be, in pixels, on a window with room for it. */
export const PANEL_MAX = 768;

/** The largest share of the window the panel takes, so the text always keeps the larger part. The stylesheet has the same limit. */
const WINDOW_SHARE = 0.4;

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Keeps a width within the limits.
 * @param width - The width that was asked for, in pixels.
 * @param windowWidth - How wide the window is. Left out where it is not known, as on the server.
 * @returns The nearest width the panel can have, as a whole number.
 * @example
 * limitPanelWidth(2000); // 768
 * limitPanelWidth(2000, 1280); // 512
 */
export const limitPanelWidth = (width: number, windowWidth = Infinity): number =>
  Math.round(
    Math.max(PANEL_MIN, Math.min(width, PANEL_MAX, Math.floor(windowWidth * WINDOW_SHARE))),
  );

/**
 * Reads the stored value.
 * @param value - The cookie's value, if it has one.
 * @returns The width within the limits, or the usual one for anything but a whole number.
 * @example
 * parsePanelWidth("400"); // 400
 * parsePanelWidth(undefined); // 288
 */
export const parsePanelWidth = (value: string | undefined): number =>
  value !== undefined && /^\d{1,5}$/.test(value) ? limitPanelWidth(Number(value)) : PANEL_WIDTH;

/**
 * Builds the cookie that stores the width, for the browser to set. The usual width removes the
 * cookie, since that is what no cookie means.
 * @param width - The width, in pixels.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The text for `document.cookie`.
 * @example
 * panelCookie(400, false); // "planshelf-panel=400; Path=/; Max-Age=31536000; SameSite=Lax"
 */
export const panelCookie = (width: number, secure: boolean): string => {
  const usual = width === PANEL_WIDTH;
  return `${PANEL_COOKIE}=${usual ? "" : width}; Path=/; Max-Age=${usual ? 0 : ONE_YEAR}; SameSite=Lax${secure ? "; Secure" : ""}`;
};
