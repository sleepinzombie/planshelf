/**
 * @file Tests for the choices the command palette makes without a browser: moving the choice with the
 * arrow keys and the line under the list.
 */

import { describe, expect, it } from "vitest";

import { clampChoice, moveChoice, statusLine } from "./palette-state";

describe("moveChoice", () => {
  it("moves down and up, and wraps around at both ends", () => {
    expect(moveChoice("ArrowDown", 0, 3)).toBe(1);
    expect(moveChoice("ArrowDown", 2, 3)).toBe(0);
    expect(moveChoice("ArrowUp", 1, 3)).toBe(0);
    expect(moveChoice("ArrowUp", 0, 3)).toBe(2);
  });

  it("stays on the first row when there are none, and ignores any other key", () => {
    expect(moveChoice("ArrowDown", 0, 0)).toBe(0);
    expect(moveChoice("ArrowUp", 0, 0)).toBe(0);
    expect(moveChoice("Enter", 0, 3)).toBeNull();
    expect(moveChoice("a", 0, 3)).toBeNull();
  });
});

describe("clampChoice", () => {
  it("keeps the choice on a row that exists", () => {
    expect(clampChoice(1, 3)).toBe(1);
    expect(clampChoice(7, 3)).toBe(2);
    expect(clampChoice(4, 0)).toBe(0);
  });
});

describe("statusLine", () => {
  const hint = "Arrow keys to move, Enter to open, Esc to close.";

  it("says what is happening while there is no answer", () => {
    expect(statusLine({ state: "idle" }, 0)).toBe(hint);
    expect(statusLine({ state: "loading" }, 0)).toBe("Searching...");
    expect(statusLine({ state: "failed" }, 0)).toBe(
      "The search failed. You can still open the search page.",
    );
  });

  it("says when nothing matched, how many of the matches are listed, and otherwise gives the hint", () => {
    expect(statusLine({ state: "done", results: [], total: 0 }, 0)).toBe(
      "No plans or docs matched.",
    );
    expect(statusLine({ state: "done", results: [], total: 12 }, 8)).toBe("Showing 8 of 12.");
    expect(statusLine({ state: "done", results: [], total: 3 }, 3)).toBe(hint);
  });
});
