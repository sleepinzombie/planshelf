/**
 * @file Shows the time of a commit the same way everywhere.
 */

/**
 * Formats the time of a commit.
 * @param iso - The ISO 8601 text GitHub sends, or empty when there was none.
 * @returns The time in UTC as `2026-01-02 15:04 UTC`, or an empty text when it cannot be read.
 * @example
 * formatWhen("2026-01-02T15:04:05+04:00"); // "2026-01-02 11:04 UTC"
 */
export const formatWhen = (iso: string): string => {
  const time = Date.parse(iso);
  return Number.isNaN(time)
    ? ""
    : `${new Date(time).toISOString().slice(0, 16).replace("T", " ")} UTC`;
};
