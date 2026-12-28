/**
 * @file Tests for leaving out an opening heading that repeats the title.
 */

import { describe, expect, it } from "vitest";

import { markdownToHast } from "./processor";
import { dropRepeatedTitle } from "./repeated-title";
import { headingsOf } from "./toc";

/**
 * Lists the headings that are left.
 * @param markdown - The document.
 * @param title - The title the page shows.
 * @returns The text of each heading.
 */
const left = (markdown: string, title: string): string[] => {
  const tree = markdownToHast(markdown);
  dropRepeatedTitle(tree, title);
  return headingsOf(tree).map((heading) => heading.text);
};

describe("dropRepeatedTitle", () => {
  it("removes an opening heading that says the same, whatever its markup, spacing and capitals", () => {
    expect(left("\n# Add a `cache`\n\nText.\n\n## Goal\n", "Add a  Cache")).toEqual(["Goal"]);
  });

  it("keeps a heading that says something else, is of a lower level or is not the first thing", () => {
    expect(left("# Another name\n", "Add a cache")).toEqual(["Another name"]);
    expect(left("## Add a cache\n", "Add a cache")).toEqual(["Add a cache"]);
    expect(left("Text.\n\n# Add a cache\n", "Add a cache")).toEqual(["Add a cache"]);
  });

  it("removes one heading only", () => {
    expect(left("# Add a cache\n\n# Add a cache\n", "Add a cache")).toEqual(["Add a cache"]);
  });
});
