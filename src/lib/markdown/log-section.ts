/**
 * @file Finds the lists of a rendered document's Log section and swaps them for a slot, so the page
 * can show something else in their place, such as the latest entries and a link to the whole log.
 */

import type { Element, Root, RootContent } from "hast";

import { headingOf } from "./toc";

/** The element that stands where the log's lists were. The page puts its own content there. */
export const LOG_SLOT_TAG = "log-slot";

/**
 * Reads a node as the element it is, if it is one.
 * @param node - A child of the tree.
 * @returns The element, or null for text and other nodes.
 */
const elementOf = (node: RootContent): Element | null => (node.type === "element" ? node : null);

/**
 * Replaces the first top-level bulleted list under the Log heading with a slot, and drops the other
 * top-level bulleted lists of the section, which ends at the next heading of the same or a higher
 * level. These are the lists the log is read from. The tree is changed in place, and nothing else
 * in it is, so the heading and any text of the section stay.
 * @param tree - A sanitised tree, which this function changes.
 * @returns Whether a list was found and replaced.
 * @example
 * replaceLogLists(markdownToHast("## Log\n\n- 2026-01-01: a")); // true
 */
export const replaceLogLists = (tree: Root): boolean => {
  const start = tree.children.findIndex((node) => {
    const heading = elementOf(node) && headingOf(elementOf(node) as Element);
    return heading?.text.toLowerCase() === "log";
  });
  const heading = start === -1 ? null : headingOf(tree.children[start] as Element);
  if (!heading) {
    return false;
  }
  const level = heading.level;
  let replaced = false;
  const children: RootContent[] = tree.children.slice(0, start + 1);
  let inSection = true;
  for (const node of tree.children.slice(start + 1)) {
    const element = elementOf(node);
    const next = element && headingOf(element);
    if (next && next.level <= level) {
      inSection = false;
    }
    if (!inSection || element?.tagName !== "ul") {
      children.push(node);
    } else if (!replaced) {
      children.push({ type: "element", tagName: LOG_SLOT_TAG, properties: {}, children: [] });
      replaced = true;
    }
  }
  tree.children = children;
  return replaced;
};
