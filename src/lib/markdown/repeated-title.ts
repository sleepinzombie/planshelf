/**
 * @file Leaves out the heading a document opens with when it only repeats the title, which the page
 * already shows above the text.
 */

import type { Root } from "hast";

import { textOf } from "./text";

/**
 * Makes two titles comparable, so that spacing and capitals do not make them different.
 * @param text - A title.
 * @returns The title to compare.
 */
const plain = (text: string): string => text.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Removes the first heading of a tree when it is the first thing in it and says what the title does.
 * A heading that says something else is part of the document and stays.
 * @param tree - The sanitised tree, which is changed in place.
 * @param title - The title the page shows.
 * @example
 * dropRepeatedTitle(markdownToHast("# Add a cache\n\nText."), "Add a cache"); // only the text is left
 */
export const dropRepeatedTitle = (tree: Root, title: string): void => {
  const index = tree.children.findIndex(
    (node) => !(node.type === "comment" || (node.type === "text" && node.value.trim() === "")),
  );
  const first = tree.children[index];
  if (
    first?.type === "element" &&
    first.tagName === "h1" &&
    plain(textOf(first)) === plain(title)
  ) {
    tree.children.splice(index, 1);
  }
};
