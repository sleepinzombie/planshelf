/**
 * @file Tests for turning the numbers in a document into links. The repositories are made up.
 */

import { describe, expect, it } from "vitest";
import { visit } from "unist-util-visit";

import { context } from "@/test/markdown";
import { markdownToHast } from "./processor";
import { textOf } from "./text";

const URL = "https://github.com/example-owner/example-repo/issues";

/**
 * Renders Markdown in a document that lists some repositories and collects the links that were
 * made for references.
 * @param source - The Markdown.
 * @param repos - The repositories the document lists.
 * @returns The text, address and attributes of each link made for a reference.
 */
const links = (source: string, repos: string[] = ["example-owner/example-repo"]) => {
  const found: {
    text: string;
    href: unknown;
    reference: unknown;
    target: unknown;
    rel: unknown;
  }[] = [];
  visit(markdownToHast(source, { ...context, repos }), "element", (node) => {
    if (node.tagName === "a" && node.properties.dataReference !== undefined) {
      found.push({
        text: textOf(node),
        href: node.properties.href,
        reference: node.properties.dataReference,
        target: node.properties.target,
        rel: node.properties.rel,
      });
    }
  });
  return found;
};

describe("a reference in a document", () => {
  it("becomes a link that opens in a new tab and says which reference it stands for", () => {
    expect(links("Merged in #12.")).toEqual([
      {
        text: "#12",
        href: `${URL}/12`,
        reference: "example-owner/example-repo#12",
        target: "_blank",
        rel: ["noopener", "noreferrer", "nofollow"],
      },
    ]);
  });

  it("links the explicit form of another repository", () => {
    expect(links("See other-owner/other.repo#7.", [])).toMatchObject([
      {
        text: "other-owner/other.repo#7",
        href: "https://github.com/other-owner/other.repo/issues/7",
      },
    ]);
  });

  it("links only the explicit form when the document lists several repositories", () => {
    expect(links("#1 and a/b#2", ["a/b", "c/d"]).map((link) => link.text)).toEqual(["a/b#2"]);
  });

  it("links nothing for a bare number when the document lists no repository", () => {
    expect(links("#1", [])).toEqual([]);
  });

  it("is found in headings, lists, tables, emphasis and quotes", () => {
    const found = links(
      "# Fix #1\n\n- item #2\n\n| a |\n| - |\n| #3 |\n\n*em #4* **#5**\n\n> quote #6\n",
    );

    expect(found.map((link) => link.text)).toEqual(["#1", "#2", "#3", "#4", "#5", "#6"]);
  });

  it("is left alone in code, code blocks and diagrams", () => {
    const source = "`#1`\n\n```\n#2\n```\n\n```mermaid\nflowchart TD\n  A --> B #3\n```\n";

    expect(links(source)).toEqual([]);
  });

  it("is left alone inside a link, and the link keeps its own address", () => {
    const tree = markdownToHast("[see #1](https://example.com/x) [#2](2026-01-01-other.md)", {
      ...context,
      repos: ["example-owner/example-repo"],
    });
    const hrefs: unknown[] = [];
    visit(tree, "element", (node) => {
      hrefs.push(node.properties.href);
    });

    expect(links("[see #1](https://example.com/x) [#2](2026-01-01-other.md)")).toEqual([]);
    expect(hrefs).toContain("https://example.com/x");
  });

  it("is not made of the number in a URL, a fragment or a language name", () => {
    expect(links("C#1 https://example.com/page#2 /x/#3 #05 #12345678")).toEqual([]);
  });

  it("is not made from a repository that fails validation", () => {
    expect(links("#1", ["a/../b"])).toEqual([]);
    expect(links("#1", ['a/b"onmouseover="x'])).toEqual([]);
  });

  it("keeps entities and neighbouring inline elements intact", () => {
    const tree = markdownToHast("a &amp; #1 <b>#2</b> &lt;#3&gt;", {
      ...context,
      repos: ["example-owner/example-repo"],
    });

    expect(textOf(tree)).toBe("a & #1 #2 <#3>");
    expect(links("a &amp; #1 <b>#2</b> &lt;#3&gt;")).toHaveLength(3);
  });
});
