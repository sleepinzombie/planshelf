/**
 * @file The colour scheme choice. It lives in a plain cookie that the server reads, so the first
 * response already carries the right scheme and nothing flashes. No value means "follow the
 * system", which the stylesheets handle with `prefers-color-scheme`. The cookie holds no secret.
 */

/** The cookie that stores the choice. */
export const THEME_COOKIE = "planshelf-theme";

/** A choice the viewer can make. "system" removes the cookie. */
export type ThemeChoice = "light" | "dark" | "system";

/** A scheme the page can be forced into. */
export type ForcedTheme = "light" | "dark";

const CHOICES: readonly ThemeChoice[] = ["light", "dark", "system"];

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Builds the cookie that stores a choice, for the browser to write when the choice is made without a
 * reload. It writes the same cookie the server action does, so either way the next page the server
 * renders has the same scheme. The system's scheme removes the cookie, since that is what no cookie
 * means.
 * @param choice - The choice made.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The cookie, as `document.cookie` takes it.
 * @example
 * themeCookie("dark", false); // "planshelf-theme=dark; Path=/; Max-Age=31536000; SameSite=Lax"
 * themeCookie("system", false); // "planshelf-theme=; Path=/; Max-Age=0; SameSite=Lax"
 */
export const themeCookie = (choice: ThemeChoice, secure: boolean): string =>
  `${THEME_COOKIE}=${choice === "system" ? "" : choice}; Path=/; Max-Age=${choice === "system" ? 0 : ONE_YEAR}; SameSite=Lax${secure ? "; Secure" : ""}`;

/**
 * The options of the cookie that stores "light" or "dark", for the server action to set. Choosing
 * the system's scheme deletes the cookie instead, which is what no cookie means.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The options for `cookies().set`.
 * @example
 * themeCookieOptions(false); // { path: "/", maxAge: 31536000, sameSite: "lax", secure: false }
 */
export const themeCookieOptions = (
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
 * parseChoice("dark"); // "dark"
 * parseChoice("blue"); // null
 */
export const parseChoice = (value: unknown): ThemeChoice | null =>
  CHOICES.find((choice) => choice === value) ?? null;

/**
 * Reads a stored cookie value. Anything but a forced scheme means the system's scheme is used.
 * @param value - The cookie's value, if it has one.
 * @returns The forced scheme, or undefined to follow the system.
 * @example
 * forcedTheme("light"); // "light"
 * forcedTheme("system"); // undefined
 */
export const forcedTheme = (value: string | undefined): ForcedTheme | undefined =>
  value === "light" || value === "dark" ? value : undefined;
