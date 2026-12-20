/**
 * @file Tests for the colour scheme choice: how a submitted or stored value is read, and the
 * cookie it is kept in.
 */

import { describe, expect, it } from "vitest";

import { THEME_COOKIE, forcedTheme, parseChoice, themeCookie, themeCookieOptions } from "./theme";

describe("the theme choice", () => {
  it("accepts only light, dark and system", () => {
    expect(parseChoice("dark")).toBe("dark");
    expect(parseChoice("system")).toBe("system");
    expect(parseChoice("blue")).toBeNull();
    expect(parseChoice(null)).toBeNull();
  });

  it("forces a scheme only for a stored light or dark", () => {
    expect(forcedTheme("light")).toBe("light");
    expect(forcedTheme("dark")).toBe("dark");
    expect(forcedTheme("system")).toBeUndefined();
    expect(forcedTheme("<script>")).toBeUndefined();
    expect(forcedTheme(undefined)).toBeUndefined();
  });
});

describe("themeCookie", () => {
  it("stores a forced scheme for a year, for every page, and not across sites", () => {
    expect(themeCookie("dark", false)).toBe(
      `${THEME_COOKIE}=dark; Path=/; Max-Age=31536000; SameSite=Lax`,
    );
    expect(themeCookie("light", false)).toContain(`${THEME_COOKIE}=light;`);
  });

  it("removes the cookie for the system's scheme, which is what no cookie means", () => {
    expect(themeCookie("system", false)).toBe(`${THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);
  });

  it("is only sent over HTTPS when the page is served over it", () => {
    expect(themeCookie("dark", true)).toMatch(/; Secure$/);
    expect(themeCookie("dark", false)).not.toContain("Secure");
  });
});

describe("themeCookieOptions", () => {
  it("keeps the cookie for a year, for every page, and not across sites, like the browser's cookie", () => {
    expect(themeCookieOptions(false)).toEqual({
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: false,
    });
  });

  it("is only sent over HTTPS when the page is served over it", () => {
    expect(themeCookieOptions(true).secure).toBe(true);
  });
});
