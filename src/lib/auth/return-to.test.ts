/**
 * @file Tests for cleaning the `returnTo` value, so it can only ever point back into the app.
 */

import { describe, expect, it } from "vitest";

import { safeReturnTo } from "./return-to";

describe("safeReturnTo", () => {
  it.each([
    ["/", "/"],
    ["/plans", "/plans"],
    ["/plans/a%20b?status=active#top", "/plans/a%20b?status=active#top"],
  ])("keeps %j", (value, expected) => {
    expect(safeReturnTo(value)).toBe(expected);
  });

  it.each([
    null,
    "",
    "plans",
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\\/evil.example",
    "/ /evil",
    "/\t/evil.example",
    "javascript:alert(1)",
    "/auth/login",
    "/auth",
    "/plans/../auth/callback",
    `/${"a".repeat(2048)}`,
  ])("falls back to / for %j", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});
