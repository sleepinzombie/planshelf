/**
 * @file Finds the fenced code blocks written in Mermaid and hands them to the page to be drawn.
 * It runs after sanitising, like the other stages that add something of the app's own, so a file
 * cannot forge what it produces: the `mermaid-diagram` element is not one the sanitiser allows,
 * and a file that writes one has it removed before this stage runs.
 *
 * The element holds the diagram's source as plain text and nothing else. The page shows that text
 * as a code block until the diagram has been drawn, and keeps showing it when it cannot be.
 */

import type { Element, ElementContent, Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

/** The name of the element that stands for a diagram. */
export const MERMAID_TAG = "mermaid-diagram";

/** The longest diagram source that is drawn, in characters. A longer one stays a code block. */
export const MAX_DIAGRAM_SOURCE = 20_000;

/**
 * Collects the text inside an element.
 * @param node - An element or one of its children.
 * @returns The text of every text node below it, joined.
 */
const textOf = (node: ElementContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map((child) => textOf(child)).join("")
      : "";

/**
 * Whether a code element was fenced as Mermaid.
 * @param code - A `code` element.
 * @returns True when its language is `mermaid`, in any case.
 */
const isMermaid = (code: Element): boolean =>
  Array.isArray(code.properties.className) &&
  code.properties.className.some((name) => String(name).toLowerCase() === "language-mermaid");

/**
 * Replaces each Mermaid code block with a diagram element that holds its source.
 * @returns A transformer for the tree.
 */
export const rehypeMermaid: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (pre, index, parent) => {
    const code = pre.children.length === 1 ? pre.children[0] : undefined;
    if (
      pre.tagName !== "pre" ||
      code?.type !== "element" ||
      code.tagName !== "code" ||
      !isMermaid(code) ||
      !parent ||
      index === undefined
    ) {
      return;
    }
    const source = textOf(code);
    if (source.trim() === "" || source.length > MAX_DIAGRAM_SOURCE) {
      return;
    }
    parent.children[index] = {
      type: "element",
      tagName: MERMAID_TAG,
      properties: {},
      children: [{ type: "text", value: source }],
    };
  });
};
