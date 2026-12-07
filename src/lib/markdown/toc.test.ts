/**
 * @file Tests for finding the headings of a rendered document.
 */

import { describe, expect, it } from "vitest";

import { markdownToHast } from "./processor";
import { headingsOf } from "./toc";

describe("headingsOf", () => {
  it("lists headings in order with their level, prefixed id and text", () => {
    const tree = markdownToHast(
      "# One\n\nText\n\n## Two *bold*\n\n### Three `code`\n\n## Two *bold*\n",
    );

    expect(headingsOf(tree)).toEqual([
      { level: 1, id: "user-content-one", text: "One" },
      { level: 2, id: "user-content-two-bold", text: "Two bold" },
      { level: 3, id: "user-content-three-code", text: "Three code" },
      { level: 2, id: "user-content-two-bold-1", text: "Two bold" },
    ]);
  });

  it("finds headings written as HTML, and leaves out ones with no text", () => {
    const tree = markdownToHast('<h2 id="custom">From HTML</h2>\n\n<h3></h3>\n\n## \n');

    expect(headingsOf(tree)).toEqual([{ level: 2, id: "user-content-custom", text: "From HTML" }]);
  });

  it("finds nothing in a document without headings", () => {
    expect(headingsOf(markdownToHast("Just text, and a [link](#x)."))).toEqual([]);
  });
});
