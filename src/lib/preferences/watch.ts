/**
 * @file The viewer's choice of what happens when a new commit reaches the repository while the app is
 * open. It lives in a plain cookie that the server reads, and no cookie means off, so nothing is
 * checked in the background until someone asks. The cookie holds no secret.
 */

/** The cookie that stores the choice. */
export const WATCH_COOKIE = "planshelf-watch";

/** Do nothing, mark the refresh button, or refresh the page. "off" removes the cookie. */
export type WatchMode = "off" | "dot" | "auto";

/** The choices, in the order they are listed, with what each is called. */
export const WATCH_CHOICES: readonly { mode: WatchMode; label: string }[] = [
  { mode: "off", label: "Do nothing" },
  { mode: "dot", label: "Show a dot" },
  { mode: "auto", label: "Update automatically" },
];

/** A year, so the choice outlives the sign-in session. */
const ONE_YEAR = 60 * 60 * 24 * 365;

/** The cookie that stores how often to check. */
export const WATCH_EVERY_COOKIE = "planshelf-watch-every";

/** How often to check unless the viewer chose otherwise, in seconds. */
export const DEFAULT_WATCH_EVERY = 30;

/** The intervals offered, in seconds. A list rather than any number, so none can be tiny. */
export const WATCH_INTERVALS: readonly { seconds: number; label: string }[] = [
  { seconds: 15, label: "15 seconds" },
  { seconds: DEFAULT_WATCH_EVERY, label: "30 seconds" },
  { seconds: 60, label: "1 minute" },
  { seconds: 300, label: "5 minutes" },
];

/**
 * Checks a submitted or stored value against the intervals.
 * @param value - The raw value, such as a form field.
 * @returns The interval in seconds, or null when it is not one of them.
 * @example
 * parseWatchEvery("60"); // 60
 * parseWatchEvery("1"); // null
 */
export const parseWatchEvery = (value: unknown): number | null =>
  WATCH_INTERVALS.find(({ seconds }) => String(seconds) === value)?.seconds ?? null;

/**
 * The options of the cookie that stores a choice other than "off", which deletes the cookie.
 * @param secure - Whether the page is served over HTTPS, so the cookie is only sent over it.
 * @returns The options for `cookies().set`.
 * @example
 * watchCookieOptions(false); // { path: "/", maxAge: 31536000, sameSite: "lax", secure: false }
 */
export const watchCookieOptions = (
  secure: boolean,
): { path: string; maxAge: number; sameSite: "lax"; secure: boolean } => ({
  path: "/",
  maxAge: ONE_YEAR,
  sameSite: "lax",
  secure,
});

/**
 * Checks a submitted or stored value against the choices.
 * @param value - The raw value, such as a form field.
 * @returns The choice, or null when it is not one of them.
 * @example
 * parseWatchMode("dot"); // "dot"
 * parseWatchMode("yes"); // null
 */
export const parseWatchMode = (value: unknown): WatchMode | null =>
  WATCH_CHOICES.find(({ mode }) => mode === value)?.mode ?? null;
