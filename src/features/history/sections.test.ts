/**
 * @file Tests for splitting a document into sections: where each one starts, which headings count,
 * how repeated headings are told apart and which headings can be linked to. The text is made up.
 */

import { describe, expect, it } from "vitest";

import { TOP_TITLE, splitSections } from "./sections";

/**
 * Lists the titles of a document's sections.
 * @param text - The document.
 * @returns The titles in order.
 */
const titles = (text: string): string[] => splitSections(text).map((section) => section.title);

describe("splitSections", () => {
  it("makes the front matter and the intro one section, and starts a new one at each heading", () => {
    const sections = splitSections(
      "---\ntitle: T\n---\n# T\n\nIntro.\n\n## One\n\na\n\n### Two\n\nb\n",
    );

    expect(sections.map((section) => section.title)).toEqual([TOP_TITLE, "T", "One", "Two"]);
    expect(sections.map((section) => section.start)).toEqual([1, 4, 8, 12]);
    expect(sections[2]?.lines).toEqual(["## One", "", "a"]);
  });

  it("always has a top section, even for an empty file or one that starts with a heading", () => {
    expect(titles("")).toEqual([TOP_TITLE]);
    expect(titles("## First\n")).toEqual([TOP_TITLE, "First"]);
    expect(splitSections("## First\n")[0]?.lines).toEqual([]);
  });

  it("does not read headings in a code fence or in the front matter", () => {
    const text = "---\n# a comment\ntitle: T\n---\n```md\n## Not a heading\n```\n\n## Real\n";

    expect(titles(text)).toEqual([TOP_TITLE, "Real"]);
  });

  it("reads a heading with trailing hashes and extra spaces, and ignores one with no text or no space", () => {
    expect(titles("##   Spaced   out   ##\n#NoSpace\n##\n")).toEqual([TOP_TITLE, "Spaced out"]);
  });

  it("tells repeated headings apart by their order", () => {
    const keys = splitSections("## Log\n\na\n\n## Log\n\nb\n").map((section) => section.key);

    expect(keys).toEqual(["", "Log#1", "Log#2"]);
  });

  it("splits a file with Windows line endings the same way", () => {
    expect(titles("Intro\r\n\r\n## One\r\n\r\ntext\r\n")).toEqual([TOP_TITLE, "One"]);
  });

  it("gives a plain heading the id the page gives it, with the suffix for a repeat", () => {
    const sections = splitSections("## Phase one: setup\n\n## Log\n\n## Log\n");

    expect(sections.map((section) => section.anchor)).toEqual([
      null,
      "user-content-phase-one-setup",
      "user-content-log",
      "user-content-log-1",
    ]);
  });

  it("gives no id to a heading that holds Markdown, but still counts it for the repeats", () => {
    const sections = splitSections("## **Bold** one\n\n## Bold one\n");

    expect(sections.map((section) => section.anchor)).toEqual([
      null,
      null,
      "user-content-bold-one-1",
    ]);
  });
});
