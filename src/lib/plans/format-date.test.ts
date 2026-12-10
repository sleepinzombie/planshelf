/**
 * @file Tests for how dates and commit times are shown.
 */

import { describe, expect, it } from "vitest";

import { formatDate, formatWhen } from "./format-date";

describe("formatDate", () => {
  it("writes a calendar date in words, without a leading zero on the day", () => {
    expect(formatDate("2026-12-10")).toBe("10 December 2026");
    expect(formatDate("2026-01-09")).toBe("9 January 2026");
  });

  it("accepts a leap day only in a leap year", () => {
    expect(formatDate("2028-02-29")).toBe("29 February 2028");
    expect(formatDate("2026-02-29")).toBe("2026-02-29");
  });

  it("shows anything that is not a real date as it was written, so a mistake in a file stays visible", () => {
    for (const value of [
      "",
      "2026-13-01",
      "2026-00-10",
      "2026-04-31",
      "2026-1-5",
      "10 Dec 2026",
      "<b>x</b>",
    ]) {
      expect(formatDate(value)).toBe(value);
    }
  });
});

describe("formatWhen", () => {
  it("writes the day in words and keeps the time, in UTC", () => {
    expect(formatWhen("2026-01-02T15:04:05Z")).toBe("2 January 2026, 15:04 UTC");
    expect(formatWhen("2026-01-02T15:04:05+04:00")).toBe("2 January 2026, 11:04 UTC");
  });

  it("uses the UTC day when the local day is different", () => {
    expect(formatWhen("2026-12-10T01:30:00+04:00")).toBe("9 December 2026, 21:30 UTC");
  });

  it("gives nothing for a time it cannot read", () => {
    expect(formatWhen("")).toBe("");
    expect(formatWhen("yesterday")).toBe("");
  });
});
