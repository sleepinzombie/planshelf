/**
 * @file Tests for finding today's date in a time zone.
 */

import { describe, expect, it } from "vitest";

import { isValidTimeZone, todayIn } from "./dates";

describe("todayIn", () => {
  const lateEvening = new Date("2026-01-01T21:00:00Z");

  it("gives the date in the time zone, which can be a day ahead of UTC", () => {
    expect(todayIn("Indian/Mauritius", lateEvening)).toBe("2026-01-02");
    expect(todayIn("UTC", lateEvening)).toBe("2026-01-01");
  });

  it("can be a day behind UTC", () => {
    expect(todayIn("America/Los_Angeles", new Date("2026-01-01T03:00:00Z"))).toBe("2025-12-31");
  });

  it("pads the month and the day", () => {
    expect(todayIn("UTC", new Date("2026-03-04T12:00:00Z"))).toBe("2026-03-04");
  });
});

describe("isValidTimeZone", () => {
  it("accepts a known zone and refuses anything else", () => {
    expect(isValidTimeZone("Europe/Paris")).toBe(true);
    expect(isValidTimeZone("Nowhere/Land")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});
