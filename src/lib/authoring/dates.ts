/**
 * @file Works out today's date in the owner's time zone. A server runs in UTC, and the owner's day
 * starts earlier, so using the server's own date would stamp yesterday early in the morning.
 */

/**
 * Tells whether a name is a time zone the runtime knows.
 * @param timeZone - An IANA time zone name, such as `Europe/Paris`.
 * @returns Whether it can be used with {@link todayIn}.
 * @example
 * isValidTimeZone("Europe/Paris"); // true
 * isValidTimeZone("Nowhere/Land"); // false
 */
export const isValidTimeZone = (timeZone: string): boolean => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

/**
 * Gives the calendar date in a time zone.
 * @param timeZone - An IANA time zone name that passed {@link isValidTimeZone}.
 * @param now - The moment to read. Defaults to the current time.
 * @returns The date as `YYYY-MM-DD`.
 * @example
 * todayIn("Indian/Mauritius", new Date("2026-01-01T21:00:00Z")); // "2026-01-02"
 */
export const todayIn = (timeZone: string, now: Date = new Date()): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  /**
   * Reads one part of the date.
   * @param type - The part's type, such as `year`.
   * @returns Its text.
   */
  const part = (type: string): string => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};
