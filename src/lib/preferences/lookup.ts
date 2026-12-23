/**
 * @file The viewer's choice to see the title and state of the pull requests and issues a document
 * mentions. It lives in a plain cookie that the server reads, and no cookie means off, so nothing
 * is looked up until someone asks. The cookie holds no secret, and the choice is only honoured where
 * the deployment allows lookups at all.
 */

/** The cookie that stores the choice. */
export const LOOKUP_COOKIE = "planshelf-lookup";

/** A choice the viewer can make. "off" removes the cookie. */
export type LookupChoice = "on" | "off";

const CHOICES: readonly LookupChoice[] = ["on", "off"];

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * The options of the cookie that stores "on". Turning the lookup off deletes the cookie, since that
 * is what no cookie means.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The options for `cookies().set`.
 * @example
 * lookupCookieOptions(false); // { path: "/", maxAge: 31536000, sameSite: "lax", secure: false }
 */
export const lookupCookieOptions = (
  secure: boolean,
): { path: string; maxAge: number; sameSite: "lax"; secure: boolean } => ({
  path: "/",
  maxAge: ONE_YEAR,
  sameSite: "lax",
  secure,
});

/**
 * Checks a submitted value against the choices.
 * @param value - The raw value, such as a form field.
 * @returns The choice, or null when it is not one of them.
 * @example
 * parseLookupChoice("on"); // "on"
 * parseLookupChoice("yes"); // null
 */
export const parseLookupChoice = (value: unknown): LookupChoice | null =>
  CHOICES.find((choice) => choice === value) ?? null;

/**
 * Reads a stored cookie value. Anything but "on" means the lookup is off.
 * @param value - The cookie's value, if it has one.
 * @returns Whether the viewer turned the lookup on.
 * @example
 * isLookupOn("on"); // true
 * isLookupOn(undefined); // false
 */
export const isLookupOn = (value: string | undefined): boolean => value === "on";

/**
 * Says which choice a switch that shows the current state asks for when it is pressed.
 * @param on - Whether the lookup is on now.
 * @returns "off" when it is on, and "on" when it is off.
 * @example
 * toggledLookupChoice(false); // "on"
 */
export const toggledLookupChoice = (on: boolean): LookupChoice => (on ? "off" : "on");
