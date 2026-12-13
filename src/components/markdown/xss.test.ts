/**
 * @file Tests that attack the Markdown pipeline with hostile input, and check that what comes out
 * is safe: only allowed elements and attributes, no script or event handler, no unsafe address,
 * and only the app's own class names. The same is checked on the HTML that is finally sent. A
 * test at the end makes sure the checks themselves can fail.
 */

import type { Element, Root } from "hast";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";

import { CONTEXTS, VECTORS } from "@/test/xss-vectors";
import { githubUrl } from "@/test/markdown";
import { markdownSchema } from "@/lib/markdown/schema";
import { markdownToHast } from "@/lib/markdown/processor";
import { NO_REPO, type RepoContext } from "@/lib/markdown/context";

import { Markdown, renderMarkdown } from "./markdown";

// A start tag, with each attribute either bare or with a quoted or unquoted value. Values are
// skipped over whole, so text that only looks like an attribute inside a quoted value, such as
// the escaped title `title="&quot; onerror=&quot;x"`, is not mistaken for one.
const START_TAG =
  /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;

const ATTRIBUTE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;

/**
 * Lists the attribute names of every start tag in some HTML.
 * @param output - The HTML.
 * @returns The names, in the order they appear.
 */
const attributeNamesIn = (output: string): string[] =>
  [...output.matchAll(START_TAG)].flatMap((tag) =>
    [...(tag[2] ?? "").matchAll(ATTRIBUTE)].map((attribute) => attribute[1] ?? ""),
  );

const ALLOWED_PROPERTIES = new Set<string>([
  "className",
  "target",
  "rel",
  "loading",
  "decoding",
  ...Object.values(markdownSchema.attributes ?? {}).flatMap((list) =>
    (list ?? []).map((item) => (Array.isArray(item) ? String(item[0]) : String(item))),
  ),
]);

// The app's own element for a Mermaid diagram. It is not in the schema, so a file cannot make one.
const ALLOWED_TAGS = new Set<string>([...(markdownSchema.tagNames ?? []), "mermaid-diagram"]);

/**
 * Finds the protocol of a URL the way a browser does, which ignores tabs and line breaks anywhere
 * and leading control characters and spaces.
 * @param url - A link or image address.
 * @returns The lower-case protocol, or null for a relative address.
 */
const protocolOf = (url: string): string | null => {
  const cleaned = url.replace(/[\t\n\r]/g, "").replace(/^[\u0000-\u0020]+/, "");
  return /^([a-z][a-z0-9+.-]*):/i.exec(cleaned)?.[1]?.toLowerCase() ?? null;
};

/**
 * Checks the invariants on one element.
 * @param node - An element of the sanitised tree.
 * @returns What is wrong with it, if anything.
 */
const elementProblems = (node: Element): string[] => {
  const problems: string[] = [];
  const at = `<${node.tagName}>`;
  if (!ALLOWED_TAGS.has(node.tagName)) {
    problems.push(`${at} is not an allowed element`);
  }
  if (
    node.tagName === "mermaid-diagram" &&
    (Object.keys(node.properties).length > 0 ||
      node.children.length !== 1 ||
      node.children[0]?.type !== "text")
  ) {
    problems.push(`${at} holds more than its source as text`);
  }
  for (const [name, value] of Object.entries(node.properties)) {
    if (!ALLOWED_PROPERTIES.has(name)) {
      problems.push(`${at} has the property ${name}`);
    }
    if (/^on/i.test(name) || name === "style" || name === "srcDoc" || name === "formAction") {
      problems.push(`${at} has the forbidden property ${name}`);
    }
    const protocols = SAFE_PROTOCOLS[name];
    if (protocols && typeof value === "string") {
      const protocol = protocolOf(value);
      if (protocol !== null && !protocols.includes(protocol)) {
        problems.push(`${at} ${name} uses the protocol ${protocol}:`);
      }
    }
    if ((name === "id" || name === "name") && !String(value).startsWith("user-content-")) {
      problems.push(`${at} has an unprefixed ${name}: ${String(value)}`);
    }
    if (name === "className") {
      for (const token of Array.isArray(value) ? value : [String(value)]) {
        if (!SAFE_CLASSES.some((pattern) => pattern.test(String(token)))) {
          problems.push(`${at} has the class ${String(token)}`);
        }
      }
    }
  }
  const src = node.properties.src;
  if (
    node.tagName === "img" &&
    (typeof src !== "string" ||
      !/^\/api\/files\/[^?#]+\.(png|jpe?g|gif|webp|avif|svg)$/i.test(src) ||
      src.includes(".."))
  ) {
    problems.push(`${at} has a source outside the app's image route: ${String(src)}`);
  }
  const href = node.properties.href;
  if (
    node.tagName === "a" &&
    typeof href === "string" &&
    !/^(#$|#user-content-|\/view\/|\/conventions|https?:|mailto:|irc:|ircs:|xmpp:)/i.test(href)
  ) {
    problems.push(`${at} has an address that was not made by the app: ${href}`);
  }
  if (node.tagName === "a" && typeof href === "string" && /^https?:/i.test(href)) {
    const rel = node.properties.rel;
    if (node.properties.target !== "_blank" || !Array.isArray(rel) || !rel.includes("noopener")) {
      problems.push(`${at} to another site can reach back to this page`);
    }
  }
  return problems;
};

/**
 * Checks the invariants on a whole tree, and on the HTML that is sent for it.
 * @param tree - The sanitised tree.
 * @param output - The HTML rendered from the same Markdown.
 * @returns Everything that is wrong, one message each. Empty when the result is safe.
 */
export const problemsWith = (tree: Root, output: string): string[] => {
  const problems: string[] = [];
  visit(tree, (node) => {
    if (node.type === "element") {
      problems.push(...elementProblems(node));
    } else if (node.type !== "text" && node.type !== "root") {
      problems.push(`the tree has a ${node.type} node`);
    }
  });
  if (FORBIDDEN_TAGS.test(output)) {
    problems.push(`the HTML has a forbidden element: ${FORBIDDEN_TAGS.exec(output)?.[0]}`);
  }
  for (const name of attributeNamesIn(output)) {
    if (FORBIDDEN_ATTRIBUTES.test(name)) {
      problems.push(`the HTML has a forbidden attribute: ${name}`);
    }
  }
  return problems;
};

/** Protocols a link may have. Anything else, such as `javascript:` or `data:`, is unsafe. */
const SAFE_PROTOCOLS: Record<string, string[]> = {
  href: ["http", "https", "mailto", "irc", "ircs", "xmpp"],
  src: ["http", "https"],
  longDesc: ["http", "https"],
  cite: ["http", "https"],
};

/** The class names the pipeline may produce: the app's own, and the few GitHub's HTML needs. */
const SAFE_CLASSES = [
  /^language-[\w+#.-]+$/,
  /^(task-list-item|contains-task-list|sr-only|footnotes|data-footnote-backref)$/,
  /^markdown-alert(-(note|tip|important|warning|caution|title))?$/,
  /^markdown-(image-blocked|dead-link)$/,
  /^markdown-badge(-(label|message|colour-[a-z]+))?$/,
  /^hl(-[ldiub](-[0-9a-f]{3,8})?)?$/,
];

/**
 * A repository with real files in it, so that attacks on links and images meet addresses that
 * resolve to something, not only addresses that lead nowhere. The document is `plans/p/doc.md`.
 */
const RICH_REPO: RepoContext = {
  documentPath: "plans/p/doc.md",
  files: new Set([
    "README.md",
    "plans/p/doc.md",
    "plans/p/other.md",
    "plans/p/a.png",
    "plans/p/evil.svg",
    "plans/p/page.html",
    "plans/p/x",
    "assets/banner.svg",
    "api/files/assets/banner.svg",
    "docs/p/notes.md",
  ]),
  entries: new Set(["plans/p/doc.md", "plans/p/other.md", "docs/p/notes.md"]),
  githubUrl,
};

/** The repositories every attack is made in. */
const REPOS: [string, RepoContext][] = [
  ["with nothing in it", NO_REPO],
  ["with files in it", RICH_REPO],
];

/** Elements that must never reach the page, whatever else is true. */
const FORBIDDEN_TAGS =
  /<(script|style|iframe|frame|frameset|object|embed|applet|svg|math|form|button|select|textarea|link|meta|base|template|noscript|video|audio|source|picture|canvas|portal|dialog)\b/i;

/** Attributes that must never reach the page. */
const FORBIDDEN_ATTRIBUTES =
  /^(on[a-z]+|style|srcdoc|srcset|formaction|action|xlink:href|ping|poster)$/i;

/**
 * Renders Markdown and reports everything unsafe about the result.
 * @param markdown - The Markdown to attack the pipeline with.
 * @param repo - The repository the document is in.
 * @returns The problems. Empty when the result is safe.
 */
const attack = (markdown: string, repo: RepoContext): string[] =>
  problemsWith(
    markdownToHast(markdown, repo),
    renderToStaticMarkup(renderMarkdown(markdown, repo).content),
  );

describe("the pipeline under attack", () => {
  describe.each(REPOS)("in a repository %s", (_, repo) => {
    it.each(CONTEXTS)("keeps every hostile input safe %s", (__, wrap) => {
      const unsafe = VECTORS.flatMap((vector) =>
        attack(wrap(vector), repo).map((problem) => `${JSON.stringify(wrap(vector))}: ${problem}`),
      );

      expect(unsafe).toEqual([]);
    });
  });

  it("covers a good number of vectors in a good number of places", () => {
    expect(VECTORS.length).toBeGreaterThan(290);
    expect(CONTEXTS.length).toBeGreaterThanOrEqual(12);
  });
});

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
