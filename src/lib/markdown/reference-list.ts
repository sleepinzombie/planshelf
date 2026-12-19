/**
 * @file Reads which pull requests and issues a rendered document mentions, from the links the
 * reference linker made. Reading the links, and not the text, means what is listed is exactly what
 * is linked.
 */

import type { Root } from "hast";
import { visit } from "unist-util-visit";

import { isRepoName } from "./context";
import { REFERENCE_ATTRIBUTE } from "./reference-links";
import { referenceKey, type Reference } from "./references";

/** A pull request or an issue a document mentions, and how many links it has there. */
export type MentionedReference = {
  /** The reference. */
  reference: Reference;
  /** How many places in the document mention it, the log included. */
  count: number;
};

const KEY = /^(.+)#([1-9]\d{0,6})$/;

/**
 * Reads the reference a link stands for from its mark.
 * @param mark - The value of the link's reference attribute.
 * @returns The reference, or null when the mark is not one the linker writes.
 */
const readMark = (mark: unknown): Reference | null => {
  const match = typeof mark === "string" ? KEY.exec(mark) : null;
  const repo = match?.[1];
  return repo && match[2] && isRepoName(repo) ? { repo, number: Number(match[2]) } : null;
};

/**
 * Collects the references a document mentions. It must be given the tree before the page swaps the
 * log's list for a card, or a reference that only the log mentions is lost.
 * @param tree - The tree made by the Markdown pipeline.
 * @returns The references in the order they first appear, each with its number of links.
 * @example
 * referencesOf(markdownToHast("see #1 and #1", context)); // [{ reference: ..., count: 2 }]
 */
export const referencesOf = (tree: Root): MentionedReference[] => {
  const found = new Map<string, MentionedReference>();
  visit(tree, "element", (node) => {
    const reference = node.tagName === "a" ? readMark(node.properties[REFERENCE_ATTRIBUTE]) : null;
    if (reference) {
      const key = referenceKey(reference);
      const known = found.get(key);
      if (known) {
        known.count += 1;
      } else {
        found.set(key, { reference, count: 1 });
      }
    }
  });
  return [...found.values()];
};
