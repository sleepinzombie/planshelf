/**
 * @file Tests for the specific attacks on the Markdown pipeline that need their own assertions,
 * and for the safety checks themselves, to make sure they can fail. The broad sweeps of hostile
 * input are in `xss-empty-repo.test.ts` and `xss-rich-repo.test.ts`.
 */

import type { Element, Root } from "hast";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { problemsWith } from "@/test/xss-checks";

import { Markdown } from "./markdown";

describe("specific attacks", () => {
  /**
   * Renders Markdown to HTML text.
   * @param markdown - The Markdown.
   * @returns The HTML.
   */
  const html = (markdown: string) =>
    renderToStaticMarkup(createElement(Markdown, { source: markdown }));

  it("drops a script and everything inside it, not just the tags", () => {
    expect(html("a <script>steal(document.cookie)</script> b")).not.toContain("steal");
    expect(html("<style>body{display:none}</style>x")).not.toContain("display");
    expect(html("<iframe>fallback text</iframe>x")).not.toContain("fallback");
    expect(html("<noscript>hidden</noscript>x")).not.toContain("hidden");
  });

  it("removes the handler, and an address that goes nowhere, but keeps the element's text", () => {
    const out = html("<img src=x onerror=alert(1)> <a href=x onclick=alert(1)>link</a>");

    expect(out).toContain('<span class="markdown-image-blocked">image</span>');
    expect(out).toContain('<a class="markdown-dead-link">link</a>');
    expect(out).not.toMatch(/onerror|onclick|alert|src=|href=/);
  });

  it("keeps the text of a link whose address is refused, as plain text", () => {
    const out = html("[click me](javascript:alert(1))");

    expect(out).toContain("<a>click me</a>");
    expect(out).not.toContain("javascript");
  });

  it("escapes markup that is only text", () => {
    const out = html("`<script>alert(1)</script>` and &lt;b&gt;");

    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).not.toContain("<script");
  });

  it("gives the page no way to be taken over through an id", () => {
    const out = html("<a name=cookie>x</a> <div id=__next>x</div> <a id=defaultView>y</a>");

    expect(out).not.toMatch(/(?<![-\w])(id|name)="(?!user-content-)/);
    expect(out).toContain('name="user-content-cookie"');
    expect(out).toContain('id="user-content-__next"');
  });
});

describe("the checks themselves", () => {
  /**
   * Builds a tree by hand with one element.
   * @param tagName - The element's name.
   * @param properties - Its properties.
   * @returns A tree holding just that element.
   */
  const treeWith = (tagName: string, properties: Element["properties"]): Root => ({
    type: "root",
    children: [{ type: "element", tagName, properties, children: [] }],
  });

  it.each<[string, Root, string]>([
    ["an element that is not allowed", treeWith("script", {}), "is not an allowed element"],
    ["an event handler", treeWith("a", { onClick: "alert(1)" }), "forbidden property onClick"],
    ["an inline style", treeWith("p", { style: "color:red" }), "forbidden property style"],
    ["a script link", treeWith("a", { href: "java\tscript:alert(1)" }), "protocol java"],
    ["a data image", treeWith("img", { src: "data:image/svg+xml,x" }), "protocol data"],
    ["an unprefixed id", treeWith("div", { id: "location" }), "unprefixed id"],
    ["a foreign class", treeWith("div", { className: ["fixed"] }), "has the class fixed"],
    ["a link that can reach back", treeWith("a", { href: "https://example.com" }), "reach back"],
    ["an unknown property", treeWith("p", { dangerouslySetInnerHTML: "x" }), "has the property"],
    [
      "a comment node",
      { type: "root", children: [{ type: "comment", value: "x" }] },
      "comment node",
    ],
  ])("notices %s", (_, tree, expected) => {
    expect(problemsWith(tree, "").join("\n")).toContain(expected);
  });

  it("notices a forbidden element or attribute in the final HTML", () => {
    const empty: Root = { type: "root", children: [] };

    expect(problemsWith(empty, '<p>x</p><svg onload="a()"></svg>').join()).toContain(
      "forbidden element",
    );
    expect(problemsWith(empty, '<img src="x" onerror="a()"/>').join()).toContain(
      "forbidden attribute",
    );
    expect(problemsWith(empty, '<p style="x">y</p>').join()).toContain("forbidden attribute");
  });

  it("does not mistake text inside an escaped attribute value for an attribute", () => {
    const empty: Root = { type: "root", children: [] };
    const escaped =
      '<img src="a.png" title="&quot; onerror=&quot;alert(1)"/> &lt;img onerror=x&gt;';

    expect(problemsWith(empty, escaped)).toEqual([]);
  });

  it("accepts a harmless tree", () => {
    const tree = treeWith("a", {
      href: "https://example.com",
      target: "_blank",
      rel: ["noopener", "noreferrer"],
    });

    expect(problemsWith(tree, '<a href="https://example.com">x</a>')).toEqual([]);
  });
});
