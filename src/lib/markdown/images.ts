/**
 * @file Sets how images load. They are fetched lazily, so a page does not start requests for
 * images the visitor never scrolls to, and React is told not to preload them in the page head.
 */

import type { Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

/**
 * A rehype plugin that makes every image load lazily and decode off the main thread.
 * @returns The transformer.
 */
export const rehypeImageDefaults: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName === "img") {
      node.properties.loading = "lazy";
      node.properties.decoding = "async";
    }
  });
};
