/**
 * @file Tests for marking the preview's blocks with their source line: every marked value is a
 * plain number, hostile text cannot reach the attribute, and a tree that is not marked is left alone.
 */

import type { Root } from "hast";
import { describe, expect, it } from "vitest";
import { visit } from "unist-util-visit";

import { markdownToHast } from "./processor";
import { markSourceLines } from "./source-lines";

const SAMPLE =
  "# Title\n\nOne\ntwo.\n\n```js\ncode\n```\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n- x\n- y\n";

/**
 * Collects the value of `dataSourceLine` on every element of a tree.
 * @param tree - The tree.
 * @returns The values, in document order.
 */
const valuesIn = (tree: Root): unknown[] => {
  const values: unknown[] = [];
  visit(tree, "element", (node) => {
    if (node.properties.dataSourceLine !== undefined) {
      values.push(node.properties.dataSourceLine);
    }
  });
  return values;
};

describe("markSourceLines", () => {
  it("marks each top-level block with the line it starts on", () => {
    const marked = markSourceLines(markdownToHast(SAMPLE)).children.flatMap((node) =>
      node.type === "element" ? [[node.tagName, node.properties.dataSourceLine]] : [],
    );
    expect(marked).toEqual([
      ["h1", 1],
      ["p", 3],
      ["pre", 6],
      ["table", 10],
      ["ul", 14],
    ]);
  });

  it("writes only numbers, whatever the text holds", () => {
    const tree = markSourceLines(
      markdownToHast(
        '<div data-source-line="x" dataSourceLine="y">raw</div>\n\n<p data-source-line="1 onclick=z">a</p>\n\nText\n',
      ),
    );
    expect(valuesIn(tree).length).toBeGreaterThan(0);
    expect(valuesIn(tree).every((value) => Number.isInteger(value))).toBe(true);
  });

  it("is not part of the pipeline, so the document page never has it", () => {
    expect(valuesIn(markdownToHast(SAMPLE))).toEqual([]);
  });
});
