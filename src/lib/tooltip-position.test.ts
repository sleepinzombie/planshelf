/**
 * @file Tests for where a tooltip is placed.
 */

import { describe, expect, it } from "vitest";

import { ALIGN, GAP, tooltipPoint, type Side } from "./tooltip-position";

const box = { left: 100, top: 200, right: 140, bottom: 230 };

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
