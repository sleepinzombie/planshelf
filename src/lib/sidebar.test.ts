/**
 * @file Tests for the stored choice of a collapsed sidebar.
 */

import { describe, expect, it } from "vitest";

import { SIDEBAR_COOKIE, isCollapsed, sidebarCookie } from "./sidebar";

describe("isCollapsed", () => {
  it("is collapsed only for the stored word, and open for anything else", () => {
    expect(isCollapsed("collapsed")).toBe(true);
    expect(isCollapsed(undefined)).toBe(false);
    expect(isCollapsed("")).toBe(false);
    expect(isCollapsed("true")).toBe(false);
    expect(isCollapsed("<script>")).toBe(false);
  });
});

describe("sidebarCookie", () => {
  it("stores a collapsed sidebar for a year, readable by every page and not sent across sites", () => {
    expect(sidebarCookie(true, false)).toBe(
      `${SIDEBAR_COOKIE}=collapsed; Path=/; Max-Age=31536000; SameSite=Lax`,
    );
  });

  it("removes the cookie when the sidebar is opened, since open is what no cookie means", () => {
    expect(sidebarCookie(false, false)).toBe(`${SIDEBAR_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);
  });

  it("is only sent over HTTPS when the page is served over it", () => {
    expect(sidebarCookie(true, true)).toMatch(/; Secure$/);
    expect(sidebarCookie(true, false)).not.toContain("Secure");
  });
});
