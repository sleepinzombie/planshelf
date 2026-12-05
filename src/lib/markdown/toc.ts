/**
 * @file Finds the headings of a rendered document, for its table of contents.
 */

import type { Root } from "hast";
import { visit } from "unist-util-visit";

import { textOf } from "./text";

/** One heading of a document. */
export type Heading = {
  /** The heading's level, from 1 for `h1` to 6 for `h6`. */
  level: number;
  /** The heading's id, which already carries the `user-content-` prefix. */
  id: string;
  /** The heading's text. */
  text: string;
};

/**
 * Lists the headings of a sanitised tree, in the order they appear. A heading with no id, or no
 * text, cannot be linked to and is left out.
 * @param tree - The sanitised tree.
 * @returns The headings.
 * @example
 * headingsOf(markdownToHast("# One\n\n## Two")); // [{ level: 1, ... }, { level: 2, ... }]
 */
export const headingsOf = (tree: Root): Heading[] => {
  const headings: Heading[] = [];
  visit(tree, "element", (node) => {
    const match = /^h([1-6])$/.exec(node.tagName);
    const id = node.properties.id;
    const text = textOf(node).trim();
    if (match?.[1] && typeof id === "string" && text !== "") {
      headings.push({ level: Number(match[1]), id, text });
    }
  });
  return headings;
};
