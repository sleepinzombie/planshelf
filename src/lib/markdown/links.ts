/**
 * @file Makes links that leave the app safe to follow: they open in a new tab, and the page they
 * open cannot reach back to this one or learn where the visitor came from.
 */

import type { Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

/**
 * A rehype plugin that marks links to other sites. Links within the page, and `mailto:` links,
 * are left as they are.
 * @returns The transformer.
 */
export const rehypeExternalLinks: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "a" || typeof node.properties.href !== "string") {
      return;
    }
    if (/^https?:/i.test(node.properties.href)) {
      node.properties.target = "_blank";
      node.properties.rel = ["noopener", "noreferrer", "nofollow"];
    }
  });
};
