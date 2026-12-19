/**
 * @file Turns the pull request and issue numbers in a document into links to GitHub. It runs
 * after sanitising, so each address is built here from digits and a validated repository, never
 * copied from the file, and before external links are marked, so the new links open in a new tab
 * like any other link that leaves the app.
 *
 * Each link it makes carries the reference it stands for, so a list of what a document mentions
 * can be read from the same links and cannot disagree with them.
 */

import type { ElementContent, Root } from "hast";
import type { Plugin } from "unified";
import { SKIP, visit } from "unist-util-visit";

import type { RepoContext } from "./context";
import { MERMAID_TAG } from "./mermaid-blocks";
import { findReferences, referenceKey, referenceUrl } from "./references";

/** The attribute that says which reference a link stands for. */
export const REFERENCE_ATTRIBUTE = "dataReference";

/** Elements whose text is not prose: code is not a reference, and a link cannot hold a link. */
const UNLINKED = new Set(["a", "code", "pre", MERMAID_TAG]);

/**
 * Splits a piece of text into text and links.
 * @param value - The text.
 * @param repos - The repositories the document lists.
 * @returns The pieces to put in its place, or null when it holds no reference.
 */
const split = (value: string, repos: readonly string[]): ElementContent[] | null => {
  const matches = findReferences(value, repos);
  if (matches.length === 0) {
    return null;
  }
  const pieces: ElementContent[] = [];
  let from = 0;
  for (const { reference, start, end } of matches) {
    if (start > from) {
      pieces.push({ type: "text", value: value.slice(from, start) });
    }
    pieces.push({
      type: "element",
      tagName: "a",
      properties: { href: referenceUrl(reference), [REFERENCE_ATTRIBUTE]: referenceKey(reference) },
      children: [{ type: "text", value: value.slice(start, end) }],
    });
    from = end;
  }
  if (from < value.length) {
    pieces.push({ type: "text", value: value.slice(from) });
  }
  return pieces;
};

/**
 * A rehype plugin that links the pull request and issue numbers in the text of a document.
 * @param context - The repository the document is in, whose listed repositories say what a bare
 * number means.
 * @returns The transformer.
 */
export const rehypeReferenceLinks: Plugin<[RepoContext], Root> = (context) => (tree) => {
  visit(tree, (node, index, parent) => {
    if (node.type === "element" && UNLINKED.has(node.tagName)) {
      return SKIP;
    }
    if (node.type !== "text" || !parent || index === undefined) {
      return;
    }
    const pieces = split(node.value, context.repos);
    if (pieces === null) {
      return;
    }
    parent.children.splice(index, 1, ...pieces);
    return [SKIP, index + pieces.length];
  });
};
