/**
 * @file Tests for what the highlighter does when it reaches its time limit. The clock is made up, so
 * they do not depend on how fast the machine is: it jumps past the limit a number of times it is
 * read, as when a grammar is compiled on a busy server, and then stands still.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { highlight } from "./highlighter";

const CODE = "const answer: number = 42; // done\nconst other = `text ${answer}`;";

/**
 * Makes the clock jump a second each time it is read, and then stop.
 * @param jumps - How many times it jumps.
 */
const slowFor = (jumps: number): void => {
  let read = 0;
  vi.spyOn(Date, "now").mockImplementation(() => Math.min((read += 1), jumps) * 1000);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("highlight", () => {
  it("colours a block in full when only the first try is too slow", () => {
    const full = highlight(CODE, "ts");
    slowFor(2);

    expect(full?.[0]?.length).toBeGreaterThan(5);
    expect(highlight(CODE, "ts")).toEqual(full);
  });

  it("gives up on the whole block when it stays too slow, and leaves no line half coloured", () => {
    slowFor(Infinity);

    expect(highlight(CODE, "ts")).toBeNull();
  });
});
