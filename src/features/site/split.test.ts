/**
 * @file Tests for the limits and keys of the line in the opening window.
 */

import { describe, expect, it } from "vitest";

import { limitSplit, splitForKey } from "./split";

describe("limitSplit", () => {
  it("keeps a position between the limits, in whole percent", () => {
    expect([limitSplit(-20), limitSplit(41.6), limitSplit(140)]).toEqual([25, 42, 75]);
  });
});

describe("splitForKey", () => {
  it.each([
    ["ArrowLeft", 50, 45],
    ["ArrowRight", 50, 55],
    ["ArrowLeft", 25, 25],
    ["ArrowRight", 75, 75],
    ["Home", 50, 25],
    ["End", 50, 75],
    ["Enter", 70, 50],
  ])("moves the line for %s from %i to %i", (key, from, to) => {
    expect(splitForKey(key, from)).toBe(to);
  });

  it("leaves other keys alone", () => {
    expect(splitForKey("a", 50)).toBeNull();
  });
});
