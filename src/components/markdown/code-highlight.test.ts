/**
 * @file Tests for colouring fenced code blocks in a rendered document: a block in a language the
 * highlighter knows, and one that cannot be coloured and must stay exactly as it was written.
 */

import type { Nodes } from "hast";
import { renderToStaticMarkup } from "react-dom/server";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";

import { markdownToHast } from "@/lib/markdown/processor";
import { renderMarkdown } from "./markdown";

/**
 * Renders Markdown to an HTML string.
 * @param markdown - The Markdown text.
 * @returns The HTML.
 */
const html = (markdown: string): string => renderToStaticMarkup(renderMarkdown(markdown).content);

/**
 * Joins the text of a node and everything below it.
 * @param node - A node of the tree.
 * @returns Its text.
 */
const joinText = (node: Nodes): string =>
  node.type === "text"
    ? node.value
    : "children" in node
      ? node.children.map((child) => joinText(child)).join("")
      : "";

/**
 * Reads the text of a code block from the tree, so the check does not depend on how HTML escapes.
 * @param markdown - The Markdown text.
 * @returns The text inside the first `code` element.
 */
const codeText = (markdown: string): string => {
  let found = "";
  visit(markdownToHast(markdown), "element", (node) => {
    if (node.tagName === "code" && !found) {
      found = joinText(node);
    }
  });
  return found;
};

describe("a fenced code block with a known language", () => {
  const out = html("```ts\nconst answer: number = 42; // done\n```");

  it("is split into coloured tokens", () => {
    expect(out).toMatch(/<span class="hl hl-l-[0-9a-f]+ hl-d-[0-9a-f]+">const<\/span>/);
  });

  it("keeps its text exactly, with the final newline", () => {
    expect(codeText("```ts\nconst answer: number = 42; // done\n```")).toBe(
      "const answer: number = 42; // done\n",
    );
  });

  it("never carries an inline style", () => {
    expect(out).not.toMatch(/style=/);
  });

  it("is found by an alias and by a name in any case", () => {
    expect(html("```sh\necho hi\n```")).toContain('class="hl ');
    expect(html('```JSON\n{"a": 1}\n```')).toContain('class="hl ');
  });

  it("keeps markup in the code as text", () => {
    const attack = html('```html\n<script>alert("x")</script>\n```');

    expect(attack).not.toContain("<script");
    expect(attack).toContain("&lt;");
    expect(codeText('```html\n<script>alert("x")</script>\n```')).toBe(
      '<script>alert("x")</script>\n',
    );
  });
});

describe("a fenced code block that cannot be coloured", () => {
  it("stays plain when the language is unknown", () => {
    const out = html("```nosuchlanguage\nsome text\n```");

    expect(out).not.toContain("<span");
    expect(out).toContain("some text");
  });

  it("stays plain when it has no language", () => {
    expect(html("```\nsome text\n```")).not.toContain("<span");
  });

  it("stays plain when it is too large", () => {
    expect(html(`\`\`\`ts\n${"const a = 1;\n".repeat(5000)}\`\`\``)).not.toContain('class="hl ');
  });

  it("stays plain when the file asks for the classes itself", () => {
    expect(html('<pre><code><span class="hl hl-l-005cc5">x</span></code></pre>')).not.toContain(
      "hl-l-",
    );
  });
});
