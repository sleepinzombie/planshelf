/**
 * @file Tests for where the account menu goes: above the button, beside a rail, and kept inside the
 * window at both sides.
 */

import { describe, expect, it } from "vitest";

import { GAP, MENU_WIDTH, placeMenu } from "./menu-placement";

const window = { width: 1200, height: 800 };
const box = { left: 12, top: 700, bottom: 740, right: 240 };

describe("placeMenu", () => {
  it("puts the menu above the button, aligned with its left edge", () => {
    expect(placeMenu({ box, edge: 256, rail: false, window })).toEqual({
      left: 12,
      bottom: 800 - (700 - GAP),
    });
  });

  it("puts the menu beside the sidebar when it is a rail, level with the button's bottom", () => {
    expect(
      placeMenu({ box: { ...box, left: 8, right: 56 }, edge: 64, rail: true, window }),
    ).toEqual({
      left: 64 + GAP,
      bottom: 800 - 740,
    });
  });

  it("keeps the menu inside the window on the left and on the right", () => {
    expect(placeMenu({ box: { ...box, left: -40 }, edge: 0, rail: false, window }).left).toBe(GAP);
    expect(placeMenu({ box: { ...box, left: 1190 }, edge: 0, rail: false, window }).left).toBe(
      1200 - MENU_WIDTH - GAP,
    );
  });
});
