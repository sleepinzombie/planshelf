/**
 * @file Small helpers for reading the text of a parsed tree.
 */

import type { Nodes } from "hast";

/**
 * Collects the text inside a node, the way a browser's `textContent` does.
 * @param node - An element, or any child of one.
 * @returns The text of the node and everything below it.
 * @example
 * textOf(h("h2", ["Plan ", h("em", "A")])); // "Plan A"
 */
export const textOf = (node: Nodes): string => {
  if (node.type === "text") {
    return node.value;
  }
  if ("children" in node) {
    return (node.children as Nodes[]).map(textOf).join("");
  }
  return "";
};
