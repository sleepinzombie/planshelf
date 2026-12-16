/**
 * @file Tests for turning the document on the page into sections to summarise: how blocks are
 * grouped under headings, what is left out, and how long code is cut. The blocks are made up, and
 * reading them off a real page is only a few lines.
 */

import { describe, expect, it } from "vitest";

import { sectionsFromBlocks, type Block } from "./body-sections";

/**
 * Makes a heading block.
 * @param value - The heading's text.
 * @returns The block.
 */
const heading = (value: string): Block => ({ kind: "heading", text: value });

/**
 * Makes a block of text.
 * @param value - The text.
 * @returns The block.
 */
const text = (value: string): Block => ({ kind: "text", text: value });

/**
 * Makes a code block.
 * @param value - The code.
 * @returns The block.
 */
const code = (value: string): Block => ({ kind: "code", text: value });

describe("sectionsFromBlocks", () => {
  it("starts a section at each heading and keeps what comes before the first one without a title", () => {
    const sections = sectionsFromBlocks([
      text("Intro."),
      heading("One"),
      text("First."),
      text("Second."),
      heading("Two"),
      text("Third."),
    ]);

    expect(sections).toEqual([
      { title: "", text: "Intro." },
      { title: "One", text: "First.\nSecond." },
      { title: "Two", text: "Third." },
    ]);
  });

  it("leaves out empty blocks and sections that end up with nothing", () => {
    const sections = sectionsFromBlocks([
      heading("Empty"),
      text("   "),
      heading("Kept"),
      text("Body."),
      heading("Also empty"),
    ]);

    expect(sections).toEqual([{ title: "Kept", text: "Body." }]);
  });

  it("collapses the white space in a heading", () => {
    expect(sectionsFromBlocks([heading("A   long\n heading"), text("x")])[0]?.title).toBe(
      "A long heading",
    );
  });

  it("cuts a long code listing and leaves a short one whole", () => {
    const long = "const a = 1;\n".repeat(100);

    const [section] = sectionsFromBlocks([heading("Code"), code("let b = 2;"), code(long)]);

    expect(section?.text.startsWith("let b = 2;\nconst a = 1;")).toBe(true);
    expect(section?.text.endsWith("\n…")).toBe(true);
    expect(section?.text.length).toBeLessThan(700);
  });

  it("has no sections for a document with no blocks", () => {
    expect(sectionsFromBlocks([])).toEqual([]);
  });
});
