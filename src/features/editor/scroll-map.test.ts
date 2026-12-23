/**
 * @file Tests for mapping a place in the text to the same place in the preview: the straight line
 * between anchors, the edges (before the first block, after the last, a block taller than the view),
 * blocks that are measured out of order, and the two panes meeting at both ends.
 */

import { describe, expect, it } from "vitest";

import { followOffset, lineAt, normalize, topFor, type Anchor } from "./scroll-map";

const TEXT: Anchor[] = [
  { line: 1, top: 8 },
  { line: 11, top: 208 },
  { line: 21, top: 308 },
];
const PREVIEW: Anchor[] = [
  { line: 1, top: 12 },
  { line: 11, top: 112 },
  { line: 21, top: 712 },
];

describe("normalize", () => {
  it("orders by line, keeps each line once and never lets an offset go back", () => {
    expect(
      normalize([
        { line: 9, top: 50 },
        { line: 3, top: 80 },
        { line: 3, top: 90 },
        { line: 1, top: 0 },
      ]),
    ).toEqual([
      { line: 1, top: 0 },
      { line: 3, top: 80 },
      { line: 9, top: 80 },
    ]);
  });

  it("gives nothing for nothing", () => {
    expect(normalize([])).toEqual([]);
  });
});

describe("lineAt and topFor", () => {
  it("interpolate between two anchors, in both directions", () => {
    expect(lineAt(TEXT, 108)).toBe(6);
    expect(topFor(PREVIEW, 6)).toBe(62);
  });

  it("clamp before the first anchor and after the last", () => {
    expect(lineAt(TEXT, 0)).toBe(1);
    expect(lineAt(TEXT, 9999)).toBe(21);
    expect(topFor(PREVIEW, 0.5)).toBe(12);
    expect(topFor(PREVIEW, 99)).toBe(712);
  });

  it("go through the lines of a block much taller than the others", () => {
    expect(topFor(PREVIEW, 16)).toBe(412);
    expect(lineAt(PREVIEW, 412)).toBe(16);
  });

  it("survive a pane with no anchors", () => {
    expect(lineAt([], 40)).toBe(1);
    expect(topFor([], 7)).toBe(0);
  });

  it("do not divide by zero where two anchors share an offset", () => {
    const flat = normalize([
      { line: 1, top: 0 },
      { line: 5, top: 50 },
      { line: 6, top: 50 },
      { line: 9, top: 90 },
    ]);
    expect(Number.isFinite(lineAt(flat, 50))).toBe(true);
    expect(Number.isFinite(topFor(flat, 5.5))).toBe(true);
  });
});

describe("followOffset", () => {
  const limits = { from: 300, to: 700 };

  it("follows the line in the middle", () => {
    expect(followOffset(TEXT, PREVIEW, 108, limits)).toBe(62);
  });

  it("meets at the start and at the end", () => {
    expect(followOffset(TEXT, PREVIEW, 0, limits)).toBe(0);
    expect(followOffset(TEXT, PREVIEW, 300, limits)).toBe(700);
    expect(followOffset(TEXT, PREVIEW, 299.5, limits)).toBe(700);
  });

  it("never goes past what the other pane can scroll", () => {
    expect(followOffset(TEXT, PREVIEW, 250, { from: 300, to: 100 })).toBe(100);
  });

  it("does not treat a pane that cannot scroll as being at its end", () => {
    expect(followOffset(TEXT, PREVIEW, 5, { from: 0, to: 700 })).toBeGreaterThanOrEqual(0);
  });

  it("keeps the same share when a pane has no blocks to go by", () => {
    expect(followOffset(TEXT, [{ line: 1, top: 400 }], 150, limits)).toBe(350);
    expect(followOffset([], PREVIEW, 150, { from: 0, to: 700 })).toBe(0);
  });
});
