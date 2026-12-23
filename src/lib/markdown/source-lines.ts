/**
 * @file Tells each top-level block of a rendered tree which line of the Markdown it came from, for the
 * editor's preview to scroll along with the text. It runs after sanitising and only on the preview's
 * tree, never on the document page's. The value written is an integer the parser worked out, not
 * text from the file, so nothing the sanitiser or the Content Security Policy guard is touched.
 */

import type { Root } from "hast";

/**
 * Writes `data-source-line` on every top-level element that knows where it started. A block the
 * pipeline built without a position, such as a diagram, is left unmarked.
 * @param tree - The sanitised tree of the text being edited. It is changed in place.
 * @returns The same tree.
 * @example
 * renderTree(markSourceLines(markdownToHast(body)));
 */
export const markSourceLines = (tree: Root): Root => {
  for (const node of tree.children) {
    const line = node.type === "element" ? node.position?.start.line : undefined;
    if (node.type === "element" && Number.isInteger(line) && (line as number) > 0) {
      node.properties = { ...node.properties, dataSourceLine: line as number };
    }
  }
  return tree;
};
