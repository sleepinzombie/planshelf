/**
 * @file Gives headings the same anchors GitHub does, and points in-page links at them.
 *
 * Heading ids come from the heading's text with the same algorithm GitHub uses, so a link such as
 * `#plan-lifecycle` that works on GitHub works here. Every id carries the `user-content-` prefix
 * that the sanitiser puts on ids a file wrote itself, so an id can never replace a property of the
 * page's `window` or `document`.
 */

import GithubSlugger from "github-slugger";
import type { Element, Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

import { textOf } from "./text";

/** The prefix on every id the rendered Markdown contains. */
export const ID_PREFIX = "user-content-";

const HEADINGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

/**
 * Decodes the part of a link after `#`, which may be percent-encoded.
 * @param fragment - The link target without the `#`.
 * @returns The decoded text, or the text as it was when it is not valid percent-encoding.
 */
const decodeFragment = (fragment: string): string => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

/**
 * A rehype plugin that adds ids to headings and prefixes in-page links to match.
 * @returns The transformer.
 */
export const rehypeAnchors: Plugin<[], Root> = () => (tree) => {
  const slugger = new GithubSlugger();
  const ids = new Set<string>();
  const links: Element[] = [];

  visit(tree, "element", (node) => {
    if (HEADINGS.has(node.tagName) && typeof node.properties.id !== "string") {
      node.properties.id = `${ID_PREFIX}${slugger.slug(textOf(node))}`;
    }
    if (typeof node.properties.id === "string") {
      ids.add(node.properties.id);
    }
    if (node.tagName === "a" && typeof node.properties.href === "string") {
      if (node.properties.href.startsWith("#") && node.properties.href.length > 1) {
        links.push(node);
      }
    }
  });

  for (const link of links) {
    const fragment = decodeFragment(String(link.properties.href).slice(1));
    // GitHub matches in-page links without regard to case, so a link to #Plan-Lifecycle works.
    const target = [fragment, fragment.toLowerCase()]
      .map((candidate) => `${ID_PREFIX}${candidate}`)
      .find((candidate) => ids.has(candidate));
    link.properties.href = `#${target ?? `${ID_PREFIX}${fragment}`}`;
  }
};
