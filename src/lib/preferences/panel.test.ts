/**
 * @file Tests for the stored width of the panel beside a document.
 */

import { describe, expect, it } from "vitest";

import {
  PANEL_COOKIE,
  PANEL_MAX,
  PANEL_MIN,
  PANEL_WIDTH,
  limitPanelWidth,
  panelCookie,
  parsePanelWidth,
} from "./panel";

describe("limitPanelWidth", () => {
  it("keeps a width between the narrowest and the widest, as a whole number", () => {
    expect(limitPanelWidth(400.6)).toBe(401);
    expect(limitPanelWidth(-50)).toBe(PANEL_MIN);
    expect(limitPanelWidth(5000)).toBe(PANEL_MAX);
  });

  it("leaves the larger part of a small window to the text", () => {
    expect(limitPanelWidth(700, 1280)).toBe(512);
    expect(limitPanelWidth(700, 1920)).toBe(700);
  });
});

describe("parsePanelWidth", () => {
  it("reads a whole number and keeps it within the limits", () => {
    expect(parsePanelWidth("400")).toBe(400);
    expect(parsePanelWidth("1")).toBe(PANEL_MIN);
    expect(parsePanelWidth("99999")).toBe(PANEL_MAX);
  });

  it.each([undefined, "", "wide", "-400", "4e2", "400px", "999999", "<script>"])(
    "gives the usual width for %j",
    (value) => {
      expect(parsePanelWidth(value)).toBe(PANEL_WIDTH);
    },
  );
});

describe("panelCookie", () => {
  it("stores the width for a year, and is only sent over HTTPS when the page is", () => {
    expect(panelCookie(400, false)).toBe(
      `${PANEL_COOKIE}=400; Path=/; Max-Age=31536000; SameSite=Lax`,
    );
    expect(panelCookie(400, true)).toMatch(/; Secure$/);
  });

  it("removes the cookie for the usual width, since that is what no cookie means", () => {
    expect(panelCookie(PANEL_WIDTH, false)).toContain(`${PANEL_COOKIE}=; Path=/; Max-Age=0`);
  });
});
