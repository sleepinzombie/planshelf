/**
 * @file Tests for reading the references a document mentions from the links made for them.
 */

import { describe, expect, it } from "vitest";

import { NO_REPO } from "./context";
import { markdownToHast } from "./processor";
import { referencesOf } from "./reference-list";

/**
 * Reads the references of some Markdown in a document that lists some repositories.
 * @param source - The Markdown.
 * @param repos - The repositories the document lists.
 * @returns Each reference as text, with its count.
 */
const listed = (source: string, repos: string[]) =>
  referencesOf(markdownToHast(source, { ...NO_REPO, repos })).map(
    ({ reference, count }) => `${reference.repo}#${reference.number} x${count}`,
  );

describe("referencesOf", () => {
  it("counts the links of each reference and lists them in the order they first appear", () => {
    expect(listed("#2, #1, #2 and #2", ["a/b"])).toEqual(["a/b#2 x3", "a/b#1 x1"]);
  });

  it("keeps the same number in two repositories apart", () => {
    expect(listed("a/b#1 and c/d#1", [])).toEqual(["a/b#1 x1", "c/d#1 x1"]);
  });

  it("lists nothing for a document with no reference, or only in code", () => {
    expect(listed("Nothing here. `#1`", ["a/b"])).toEqual([]);
  });

  it("ignores a link that merely carries a mark it did not get from the linker", () => {
    expect(listed('<a href="https://example.com" data-reference="x#1">x</a>', [])).toEqual([]);
  });
});
