/**
 * @file Turns the document on the page into the sections to summarise. It reads what the reader
 * sees instead of asking the server for the Markdown again, so the page carries nothing extra for
 * the many browsers that cannot summarise. The grouping works on plain blocks, so it needs no
 * page to be tested, and only a few lines read them off the page.
 */

import type { SourceSection } from "./summarise";

/** Matches the element that holds the rendered document. */
export const BODY_SELECTOR = "[data-document-body] .markdown-body";

/** The most of a code listing that is kept. A plan's code is context, and it uses up the model's room. */
const CODE_LIMIT = 600;

/** One top-level piece of the document: a heading, a code listing or any other block. */
export type Block = {
  /** What kind of block it is. */
  kind: "heading" | "code" | "text";
  /** Its text, as the reader sees it. */
  text: string;
};

/**
 * Cuts a code listing short.
 * @param code - The code.
 * @returns The code, or its start followed by an ellipsis when it is long.
 */
const clip = (code: string): string =>
  code.length > CODE_LIMIT ? `${code.slice(0, CODE_LIMIT).trimEnd()}\n…` : code;

/**
 * Groups blocks into sections. A heading starts a section, and what comes before the first heading
 * is one without a title. Empty blocks, and sections left with nothing in them, are dropped.
 * @param blocks - The document's blocks, in order.
 * @returns The sections with something to summarise.
 * @example
 * sectionsFromBlocks([{ kind: "heading", text: "Plan" }, { kind: "text", text: "Do it." }]);
 * // [{ title: "Plan", text: "Do it." }]
 */
export const sectionsFromBlocks = (blocks: readonly Block[]): SourceSection[] => {
  const sections: { title: string; lines: string[] }[] = [{ title: "", lines: [] }];
  for (const block of blocks) {
    const text = block.text.trim();
    if (text === "") {
      continue;
    }
    if (block.kind === "heading") {
      sections.push({ title: text.replace(/\s+/g, " "), lines: [] });
    } else {
      sections[sections.length - 1]?.lines.push(block.kind === "code" ? clip(text) : text);
    }
  }
  return sections
    .filter((section) => section.lines.length > 0)
    .map((section) => ({ title: section.title, text: section.lines.join("\n") }));
};

/**
 * Reads the text of an element as the reader sees it, which keeps the line breaks between a
 * list's items that `textContent` joins together.
 * @param element - An element of the page.
 * @returns Its text.
 */
const visibleText = (element: Element): string =>
  (element as HTMLElement).innerText ?? element.textContent ?? "";

/**
 * Reads the document's blocks off the page. A code block's header and its copy button are left
 * out, because they are controls and not part of the document.
 * @param body - The element that holds the rendered document.
 * @returns The blocks, in order.
 */
export const blocksOf = (body: Element): Block[] =>
  Array.from(body.children, (child): Block => {
    if (/^H[1-6]$/.test(child.tagName)) {
      return { kind: "heading", text: visibleText(child) };
    }
    if (child.classList.contains("markdown-code")) {
      return { kind: "code", text: child.querySelector("pre")?.textContent ?? "" };
    }
    return { kind: "text", text: visibleText(child) };
  });
