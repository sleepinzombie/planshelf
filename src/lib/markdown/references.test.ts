/**
 * @file Tests for finding pull request and issue numbers in a text. The repositories are made up.
 */

import { describe, expect, it } from "vitest";

import { findReferences, referenceKey, referenceUrl } from "./references";

const ONE = ["example-owner/example-repo"];

/**
 * Finds references and reports them as the text each one stands for.
 * @param text - The text to search.
 * @param repos - The repositories the document lists.
 * @returns The keys of the references, in order.
 */
const keys = (text: string, repos: string[]): string[] =>
  findReferences(text, repos).map(({ reference }) => referenceKey(reference));

describe("findReferences", () => {
  it("reads a bare number as the one repository the document lists", () => {
    expect(keys("see #12, and (#3).", ONE)).toEqual([
      "example-owner/example-repo#12",
      "example-owner/example-repo#3",
    ]);
  });

  it("says where the reference sits", () => {
    expect(findReferences("see #12 now", ONE)).toMatchObject([{ start: 4, end: 7 }]);
  });

  it("leaves a bare number alone when the document lists several repositories or none", () => {
    expect(keys("see #12", ["a/b", "c/d"])).toEqual([]);
    expect(keys("see #12", [])).toEqual([]);
  });

  it("always reads the explicit form", () => {
    expect(keys("a-b/c.d#5 and x_y/z#6", [])).toEqual(["a-b/c.d#5", "x_y/z#6"]);
    expect(keys("a/b#5 and #6", ["c/d", "e/f"])).toEqual(["a/b#5"]);
    expect(keys("a/b#5 and #6", ["c/d"])).toEqual(["a/b#5", "c/d#6"]);
  });

  it("ignores numbers that are not references", () => {
    const text = "C#1 page#2 /#3 ##4 1.#5 #0 #012 #12345678 #12abc &#35; x#";

    expect(keys(text, ONE)).toEqual([]);
  });

  it("reads the largest number it allows", () => {
    expect(keys("#9999999", ONE)).toEqual(["example-owner/example-repo#9999999"]);
  });

  it("ignores an owner and name that fail validation", () => {
    expect(keys("../b#1 a/..#2 ./b#3", ONE)).toEqual([]);
  });
});

describe("referenceUrl", () => {
  it("builds the issue address on GitHub", () => {
    expect(referenceUrl({ repo: "example-owner/example-repo", number: 12 })).toBe(
      "https://github.com/example-owner/example-repo/issues/12",
    );
  });
});
