/**
 * @file Tests for the lookup choice: the cookie it is stored in, and how a stored or submitted
 * value is read.
 */

import { describe, expect, it } from "vitest";

import { isLookupOn, lookupCookieOptions, parseLookupChoice, toggledLookupChoice } from "./lookup";

describe("lookupCookieOptions", () => {
  it("keeps the cookie for a year, for every page, and not across sites", () => {
    expect(lookupCookieOptions(false)).toEqual({
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: false,
    });
  });

  it("is only sent over HTTPS when the page is served over it", () => {
    expect(lookupCookieOptions(true).secure).toBe(true);
  });
});

describe("reading the choice", () => {
  it("accepts only on and off from a form", () => {
    expect(parseLookupChoice("on")).toBe("on");
    expect(parseLookupChoice("off")).toBe("off");
    expect(parseLookupChoice("yes")).toBeNull();
    expect(parseLookupChoice(null)).toBeNull();
  });

  it("is on only for a stored on, so a missing or odd cookie means off", () => {
    expect(isLookupOn("on")).toBe(true);
    expect(isLookupOn(undefined)).toBe(false);
    expect(isLookupOn("")).toBe(false);
    expect(isLookupOn("ON")).toBe(false);
    expect(isLookupOn("<script>")).toBe(false);
  });
});

describe("toggledLookupChoice", () => {
  it("asks for the opposite of the state shown", () => {
    expect(toggledLookupChoice(false)).toBe("on");
    expect(toggledLookupChoice(true)).toBe("off");
  });
});
