/**
 * @file Finds the headings of a rendered document, for its table of contents.
 */

import type { Element, Root } from "hast";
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
 * Reads one element as a heading. A heading with no id, or no text, cannot be linked to and is
 * not one as far as the page is concerned.
 * @param node - An element of the sanitised tree.
 * @returns The heading, or null when the element is not a heading that can be linked to.
 * @example
 * headingOf(h2Element); // { level: 2, id: "user-content-two", text: "Two" }
 */
export const headingOf = (node: Element): Heading | null => {
  const match = /^h([1-6])$/.exec(node.tagName);
  const id = node.properties.id;
  const text = textOf(node).trim();
  return match?.[1] && typeof id === "string" && text !== ""
    ? { level: Number(match[1]), id, text }
    : null;
};

/**
 * Lists the headings of a sanitised tree, in the order they appear.
 * @param tree - The sanitised tree.
 * @returns The headings.
 * @example
 * headingsOf(markdownToHast("# One\n\n## Two")); // [{ level: 1, ... }, { level: 2, ... }]
 */
export const headingsOf = (tree: Root): Heading[] => {
  const headings: Heading[] = [];
  visit(tree, "element", (node) => {
    const heading = headingOf(node);
    if (heading) {
      headings.push(heading);
    }
  });
  return headings;
};
