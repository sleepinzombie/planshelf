/**
 * @file Colours fenced code blocks. It runs after sanitising, so the classes it adds are the app's
 * own and a file cannot forge them. Only the text of the block is read: it is split into tokens and
 * put back as text, so the block says exactly what it said before, with spans around the pieces.
 */

import type { Element, ElementContent, Root } from "hast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

import { highlight, isKnownLanguage, type HighlightToken } from "./highlighter";

const LANGUAGE_CLASS = /^language-(.+)$/;

/**
 * Collects the text inside an element.
 * @param node - An element or one of its children.
 * @returns The text of every text node below it, joined.
 */
const textOf = (node: ElementContent): string =>
  node.type === "text"
    ? node.value
    : node.type === "element"
      ? node.children.map(textOf).join("")
      : "";

/**
 * Finds the language a code element was fenced with.
 * @param code - A `code` element.
 * @returns The language, or null when none was given or the highlighter does not know it.
 */
const languageOf = (code: Element): string | null => {
  const classes = Array.isArray(code.properties.className) ? code.properties.className : [];
  const lang = classes.map((name) => LANGUAGE_CLASS.exec(String(name))?.[1]).find(Boolean);
  return lang && isKnownLanguage(lang) ? lang : null;
};

/**
 * Builds the node for one token.
 * @param token - A piece of a line with its colours.
 * @returns A span with the classes for its colours, or plain text when it has none.
 */
const nodeFor = (token: HighlightToken): ElementContent => {
  const className = [
    ...(token.light || token.dark ? ["hl"] : []),
    ...(token.light ? [`hl-l-${token.light}`] : []),
    ...(token.dark ? [`hl-d-${token.dark}`] : []),
    ...(token.fontStyle & 1 ? ["hl-i"] : []),
    ...(token.fontStyle & 2 ? ["hl-b"] : []),
    ...(token.fontStyle & 4 ? ["hl-u"] : []),
  ];
  return className.length > 0
    ? {
        type: "element",
        tagName: "span",
        properties: { className },
        children: [{ type: "text", value: token.content }],
      }
    : { type: "text", value: token.content };
};

/**
 * Replaces the text of each code block that has a known language with coloured tokens. A block
 * with no language, an unknown one or one that is too large is left as plain text.
 * @returns A transformer for the tree.
 */
export const rehypeCodeHighlight: Plugin<[], Root> = () => (tree) => {
  visit(tree, "element", (pre) => {
    const code = pre.children.length === 1 ? pre.children[0] : undefined;
    if (pre.tagName !== "pre" || code?.type !== "element" || code.tagName !== "code") {
      return;
    }
    const lang = languageOf(code);
    const text = textOf(code);
    // The final newline is kept out of the tokens, so the grammar does not see an empty last line.
    const source = text.endsWith("\n") ? text.slice(0, -1) : text;
    const lines = lang ? highlight(source, lang) : null;
    if (!lines) {
      return;
    }
    code.children = [
      ...lines.flatMap((line, index): ElementContent[] => [
        ...(index > 0 ? [{ type: "text", value: "\n" } as const] : []),
        ...line.map(nodeFor),
      ]),
      ...(text.endsWith("\n") ? [{ type: "text", value: "\n" } as const] : []),
    ];
  });
};
