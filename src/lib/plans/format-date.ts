/**
 * @file Shows dates the same way everywhere, as `10 December 2026`. The month names are written out
 * here instead of coming from the browser's locale, so the server and the browser always agree.
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Writes a year, month and day as `10 December 2026`.
 * @param year - The year.
 * @param month - The month, from 0 for January.
 * @param day - The day of the month, from 1.
 * @returns The date in words.
 */
const words = (year: number, month: number, day: number): string =>
  `${day} ${MONTHS[month]} ${year}`;

/**
 * Formats a calendar date from a plan or a doc. It has no time zone, so it is read from the text
 * and never through a `Date`, which could move it to another day. A value that is not a real date
 * comes from a file and is shown as written, so a mistake in the file stays visible.
 * @param value - The date as written in the front matter, such as `2026-01-09`.
 * @returns The date as `9 January 2026`, or the value unchanged when it is not a valid date.
 * @example
 * formatDate("2026-12-10"); // "10 December 2026"
 * formatDate("2026-02-30"); // "2026-02-30"
 */
export const formatDate = (value: string): string => {
  const match = CALENDAR_DATE.exec(value);
  if (!match) {
    return value;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  // Day 0 of the next month is the last day of this one, so an impossible date, such as the 30th
  // of February, does not match itself.
  const exists = new Date(Date.UTC(year, month + 1, 0)).getUTCDate() >= day && day >= 1;
  return month >= 0 && month <= 11 && exists ? words(year, month, day) : value;
};

/**
 * Formats the time of a commit. The time is kept, because two commits often share a day.
 * @param iso - The ISO 8601 text GitHub sends, or empty when there was none.
 * @returns The time in UTC as `2 January 2026, 15:04 UTC`, or an empty text when it cannot be read.
 * @example
 * formatWhen("2026-01-02T15:04:05+04:00"); // "2 January 2026, 11:04 UTC"
 */
export const formatWhen = (iso: string): string => {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) {
    return "";
  }
  const moment = new Date(time);
  return `${words(moment.getUTCFullYear(), moment.getUTCMonth(), moment.getUTCDate())}, ${moment
    .toISOString()
    .slice(11, 16)} UTC`;
};
