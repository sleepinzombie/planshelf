/**
 * @file Turns GitHub's alert blockquotes, such as `> [!NOTE]`, into alert boxes.
 *
 * It runs after sanitising, so the class names it adds are the app's own. The sanitiser removes
 * every class a file asks for, which is what stops a file from borrowing the app's styles.
 */

import type { Element, ElementContent, Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

/** The kinds of alert GitHub knows, with the title each one shows. */
export const ALERTS = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
} as const;

type AlertKind = keyof typeof ALERTS;

const MARKER = /^\[!(note|tip|important|warning|caution)\][ \t]*(?:\r?\n)?/i;

/**
 * Whether a child is only white space, such as the newline between two block elements.
 * @param node - A child of an element.
 * @returns Whether it is a text node with nothing but white space in it.
 */
const isBlank = (node: ElementContent): boolean => node.type === "text" && node.value.trim() === "";

/**
 * Finds the alert marker at the start of a blockquote's first paragraph and removes it.
 * @param quote - A blockquote element.
 * @returns The kind of alert, or null when the blockquote is an ordinary quote.
 */
const takeMarker = (quote: Element): AlertKind | null => {
  const paragraph = quote.children.find((child) => !isBlank(child));
  if (paragraph?.type !== "element" || paragraph.tagName !== "p") {
    return null;
  }
  const first = paragraph.children[0];
  const match = first?.type === "text" ? MARKER.exec(first.value) : null;
  if (!match?.[1] || first?.type !== "text") {
    return null;
  }
  first.value = first.value.slice(match[0].length);
  if (first.value === "") {
    paragraph.children.shift();
  }
  if (paragraph.children.length === 0) {
    quote.children.splice(quote.children.indexOf(paragraph), 1);
  }
  return match[1].toLowerCase() as AlertKind;
};

/**
 * A rehype plugin that rewrites alert blockquotes into `div`s with a title.
 * @returns The transformer.
 */
export const rehypeAlerts: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (node) => {
    if (node.tagName !== "blockquote") {
      return;
    }
    const kind = takeMarker(node);
    if (!kind) {
      return;
    }
    node.tagName = "div";
    node.properties = { className: ["markdown-alert", `markdown-alert-${kind}`] };
    node.children.unshift({
      type: "element",
      tagName: "p",
      properties: { className: ["markdown-alert-title"] },
      children: [{ type: "text", value: ALERTS[kind] }],
    });
  });
};
