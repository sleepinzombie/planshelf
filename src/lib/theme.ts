/**
 * @file The colour scheme choice. It lives in a plain cookie that the server reads, so the first
 * response already carries the right scheme and nothing flashes. No value means "follow the
 * system", which the stylesheets handle with `prefers-color-scheme`. The cookie holds no secret.
 */

/** The cookie that stores the choice. */
export const THEME_COOKIE = "planshelf-theme";

/** The route that changes the choice. */
export const THEME_PATH = "/theme";

/** A choice the viewer can make. "system" removes the cookie. */
export type ThemeChoice = "light" | "dark" | "system";

/** A scheme the page can be forced into. */
export type ForcedTheme = "light" | "dark";

const CHOICES: readonly ThemeChoice[] = ["light", "dark", "system"];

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

/**
 * Picks the next choice when the toggle is pressed: from the system's scheme to light, then dark,
 * then back.
 * @param current - What is stored now.
 * @returns The choice the button submits.
 * @example
 * nextChoice(undefined); // "light"
 */
export const nextChoice = (current: ForcedTheme | undefined): ThemeChoice =>
  current === undefined ? "light" : current === "light" ? "dark" : "system";
