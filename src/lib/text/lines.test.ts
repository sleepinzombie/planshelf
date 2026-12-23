/**
 * @file Tests for the two ways lines are split: a file read as data ends a line at every character
 * another tool might, and Markdown only where CommonMark does.
 */

import { describe, expect, it } from "vitest";

import { dataLines, markdownLines } from "./lines";

describe("dataLines", () => {
  it.each(["\n", "\r", "\r\n", "\v", "\f", "\x1c", "\x1d", "\x1e", "\x85", "\u2028", "\u2029"])(
    "ends a line at %j",
    (separator) => {
      expect(dataLines(`a${separator}b`)).toEqual(["a", "b"]);
    },
  );

  it("does not end a line at a tab or a space", () => {
    expect(dataLines("a\tb c")).toEqual(["a\tb c"]);
  });

  it("counts a carriage return and a line feed together as one end", () => {
    expect(dataLines("a\r\nb")).toEqual(["a", "b"]);
  });
});

describe("markdownLines", () => {
  it("ends a line only at a line feed, a carriage return or both", () => {
    expect(markdownLines("a\nb\rc\r\nd")).toEqual(["a", "b", "c", "d"]);
  });

  it("leaves the other characters that would end a data line inside the line", () => {
    expect(markdownLines("a\u2028b\x85c\vd")).toEqual(["a\u2028b\x85c\vd"]);
  });
});
