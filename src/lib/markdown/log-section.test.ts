/**
 * @file Tests for swapping the lists of a rendered Log section for a slot.
 */

import type { Element } from "hast";
import { describe, expect, it } from "vitest";

import { LOG_SLOT_TAG, replaceLogLists } from "./log-section";
import { markdownToHast } from "./processor";

/**
 * Lists the tag of every top-level element of a tree, which is enough to see what was swapped.
 * @param markdown - The Markdown to render.
 * @returns The tags, and whether a list was replaced.
 */
const run = (markdown: string): { tags: string[]; replaced: boolean } => {
  const tree = markdownToHast(markdown);
  const replaced = replaceLogLists(tree);
  return {
    tags: tree.children
      .filter((node): node is Element => node.type === "element")
      .map((node) => node.tagName),
    replaced,
  };
};

describe("replaceLogLists", () => {
  it("replaces the list under the Log heading and keeps the heading and what is around it", () => {
    const { tags, replaced } = run(
      "# T\n\n## Log\n\n- 2026-01-01: a\n- 2026-01-02: b\n\n## After\n\n- kept\n",
    );

    expect(replaced).toBe(true);
    expect(tags).toEqual(["h1", "h2", LOG_SLOT_TAG, "h2", "ul"]);
  });

  it("keeps text between the heading and the list, and drops further lists of the section", () => {
    const { tags } = run(
      "## Log\n\nIntro.\n\n- 2026-01-01: a\n\n### Older\n\n- 2026-01-02: b\n\n## End\n",
    );

    expect(tags).toEqual(["h2", "p", LOG_SLOT_TAG, "h3", "h2"]);
  });

  it("does nothing without a Log heading or a list under it", () => {
    expect(run("## Notes\n\n- a\n")).toEqual({ tags: ["h2", "ul"], replaced: false });
    expect(run("## Log\n\nJust prose.\n")).toEqual({ tags: ["h2", "p"], replaced: false });
    expect(run("## Logistics\n\n- a\n").replaced).toBe(false);
  });

  it("takes the bullets nested inside an entry away with the entry", () => {
    const tree = markdownToHast("## Log\n\n- 2026-01-01: a\n  - nested\n");

    expect(replaceLogLists(tree)).toBe(true);
    expect(JSON.stringify(tree)).not.toContain("nested");
  });
});
