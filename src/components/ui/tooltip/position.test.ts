/**
 * @file Tests for where a tooltip is placed.
 */

import { describe, expect, it } from "vitest";

import { ALIGN, EDGE, GAP, shiftInside, tooltipPoint, type Side } from "./position";

const box = { left: 100, top: 200, right: 140, bottom: 230 };

describe("shiftInside", () => {
  const view = { width: 400, height: 300 };

  it("leaves a tooltip that fits where it is", () => {
    expect(shiftInside(box, view)).toEqual({ x: 0, y: 0 });
  });

  it("moves a tooltip that sticks out back from each edge", () => {
    expect(shiftInside({ left: 350, top: 280, right: 430, bottom: 310 }, view)).toEqual({
      x: -30 - EDGE,
      y: -10 - EDGE,
    });
    expect(shiftInside({ left: -20, top: -5, right: 60, bottom: 25 }, view)).toEqual({
      x: 20 + EDGE,
      y: 5 + EDGE,
    });
  });

  it("keeps the start of a tooltip that is too wide in view", () => {
    expect(shiftInside({ left: 50, top: 50, right: 550, bottom: 80 }, view).x).toBe(EDGE - 50);
  });
});

describe("tooltipPoint", () => {
  it("puts the point a gap away from the middle of the edge that faces the tooltip", () => {
    expect(tooltipPoint(box, "right")).toEqual({ left: 140 + GAP, top: 215 });
    expect(tooltipPoint(box, "left")).toEqual({ left: 100 - GAP, top: 215 });
    expect(tooltipPoint(box, "top")).toEqual({ left: 120, top: 200 - GAP });
    expect(tooltipPoint(box, "bottom")).toEqual({ left: 120, top: 230 + GAP });
  });

  it("has a way to line the tooltip up on its point for every side", () => {
    for (const side of ["top", "right", "bottom", "left"] as Side[]) {
      expect(ALIGN[side]).toMatch(/translate/);
    }
    expect(ALIGN.right).not.toContain("translate-x");
    expect(ALIGN.left).toContain("-translate-x-full");
  });
});
