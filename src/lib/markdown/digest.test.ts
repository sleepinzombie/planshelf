/**
 * @file Tests for working out a document's digest: its task counts and its Summary section.
 */

import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";

import { countTasks, digestOf, summaryOf } from "./digest";
import { markdownToHast } from "./processor";
import { textOf } from "./text";

const EMPTY: Root = { type: "root", children: [] };

describe("countTasks", () => {
  it("counts ticked and open tasks, overall and in the section they sit under", () => {
    const tree = markdownToHast(
      "# Title\n\n- [x] before any section\n\n## One\n\n- [x] a\n- [ ] b\n  - [ ] nested\n\n## Two\n\n1. [X] c\n",
    );

    const { done, open, sections } = countTasks(tree);

    expect({ done, open }).toEqual({ done: 3, open: 2 });
    expect(sections.map(({ text, done: d, open: o }) => [text, d, o])).toEqual([
      ["One", 1, 2],
      ["Two", 1, 0],
    ]);
  });

  it("puts tasks under a deep heading in the nearest section the contents lists", () => {
    const tree = markdownToHast("## A\n\n##### Deep\n\n- [ ] x\n\n### Next\n\n- [x] y\n");

    expect(countTasks(tree).sections.map(({ text, done, open }) => [text, done, open])).toEqual([
      ["A", 0, 1],
      ["Next", 1, 0],
    ]);
  });

  it("ignores plain list items, checkbox text in code and a checkbox that is not first", () => {
    const tree = markdownToHast(
      "## A\n\n- plain\n- [ ] real\n- text [ ] later\n\n```\n- [ ] in code\n```\n\n`- [ ] inline`\n",
    );

    expect(countTasks(tree)).toMatchObject({ done: 0, open: 1 });
  });

  it("counts nothing in a document without tasks", () => {
    expect(countTasks(markdownToHast("Just text."))).toEqual({ done: 0, open: 0, sections: [] });
  });
});

describe("summaryOf", () => {
  it("takes what is under the Summary heading, up to the next heading of its level", () => {
    const tree = markdownToHast(
      "# T\n\n## summary\n\nFirst.\n\n### Detail\n\nMore.\n\n## Next\n\nNo.",
    );

    const text = textOf(summaryOf(tree) ?? EMPTY);

    expect(text).toContain("First.");
    expect(text).toContain("More.");
    expect(text).not.toContain("No.");
  });

  it("leaves out the ids, because the section is on the page twice", () => {
    const tree = markdownToHast("## Summary\n\n### Inner\n\nText[^1]\n\n[^1]: Note.\n");

    const ids: unknown[] = [];
    visit(summaryOf(tree) ?? EMPTY, "element", (node) => {
      ids.push(node.properties.id);
    });

    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every((id) => id === undefined)).toBe(true);
  });

  it("is null when there is no Summary section or it is empty", () => {
    expect(summaryOf(markdownToHast("## Plan\n\nText"))).toBeNull();
    expect(summaryOf(markdownToHast("## Summary\n\n## Plan\n\nText"))).toBeNull();
  });

  it("does not change the tree it reads", () => {
    const tree = markdownToHast("## Summary\n\nText\n");
    const before = JSON.stringify(tree);

    summaryOf(tree);

    expect(JSON.stringify(tree)).toBe(before);
  });
});

describe("digestOf", () => {
  it("puts the counts and the summary together", () => {
    const digest = digestOf(markdownToHast("## Summary\n\nShort.\n\n## Plan\n\n- [x] one\n"));

    expect(digest).toMatchObject({ done: 1, open: 0 });
    expect(digest.summary).not.toBeNull();
  });
});
