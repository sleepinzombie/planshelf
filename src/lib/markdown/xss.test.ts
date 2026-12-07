/**
 * @file The XSS suite. Markdown files are untrusted, so this attacks the pipeline with known
 * hostile inputs, each one placed in many different Markdown contexts, and checks what comes out.
 *
 * It does not compare against expected output. For every result it checks invariants that must
 * hold for anything the pipeline produces: only allowed elements and attributes, links and images
 * only with safe protocols, no event handlers, no inline styles, every id carrying the prefix
 * that stops DOM clobbering, and only the app's own class names. The same is checked on the HTML
 * that is finally sent. A test at the end makes sure the checks themselves can fail.
 */

import type { Element, Root } from "hast";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";

import { NO_REPO, type RepoContext } from "./context";
import { markdownToHast } from "./processor";
import { Markdown, renderMarkdown } from "./render";
import { markdownSchema } from "./schema";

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
 * Where a file is on GitHub in the made-up repository.
 * @param path - The file's path.
 * @returns The address.
 */
const githubUrl = (path: string): string =>
  `https://github.com/example-owner/example-plans/blob/abc/${path}`;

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

const SCRIPT_LINKS = [
  "javascript:alert(1)",
  "JaVaScRiPt:alert(1)",
  "  javascript:alert(1)",
  "java\tscript:alert(1)",
  "java\nscript:alert(1)",
  "\u0001javascript:alert(1)",
  "&#106;avascript:alert(1)",
  "&#x6A;avascript:alert(1)",
  "&#0000106avascript:alert(1)",
  "javascript&colon;alert(1)",
  "jav&#x09;ascript:alert(1)",
  "jav&#x0A;ascript:alert(1)",
  "vbscript:msgbox(1)",
  "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
  "data:text/html,<script>alert(1)</script>",
  "file:///etc/passwd",
  "blob:https://example.com/00000000-0000-0000-0000-000000000000",
  "view-source:https://example.com",
  "about:blank",
  "ms-its:x",
  "intent://x#Intent;scheme=a;end",
];

/** Hostile Markdown and HTML, each a complete input on its own. */
const VECTORS: string[] = [
  // Markdown links and images with dangerous protocols, in every syntax that makes one.
  ...SCRIPT_LINKS.flatMap((url) => [
    `[x](${url})`,
    `[x](<${url}>)`,
    `[x]( ${url} )`,
    `![x](${url})`,
    `[x][r]\n\n[r]: ${url}`,
    `<a href="${url}">x</a>`,
    `<a href='${url}'>x</a>`,
    `<a href=${url.replace(/\s/g, "")}>x</a>`,
    `<img src="${url}">`,
    `<area href="${url}">`,
  ]),
  "<javascript:alert(1)>",
  '<https://example.com/"onmouseover="alert(1)>',
  '[x](https://example.com ""><script>alert(1)</script>")',
  '[x](https://example.com/"><script>alert(1)</script>)',
  '![x](a.png "\\" onerror=\\"alert(1)")',
  "![x](a.png 'onerror=alert(1)')",
  '![x"><script>alert(1)</script>](a.png)',
  // Scripts, in every disguise.
  "<script>alert(1)</script>",
  "<ScRiPt>alert(1)</sCrIpT>",
  "<script src=https://evil.example/x.js></script>",
  "<scr<script>ipt>alert(1)</scr</script>ipt>",
  '<script\ttype="text/javascript">alert(1)</script>',
  "<<script>alert(1);//<</script>",
  "<!--<script>alert(1)</script>-->",
  "<![CDATA[<script>alert(1)</script>]]>",
  "<? <script>alert(1)</script> ?>",
  "<script>alert(1)",
  "<script/src=data:,alert(1)>",
  // Event handlers.
  "<img src=x onerror=alert(1)>",
  "<img src=x oNeRrOr=alert(1)>",
  "<img/src=x/onerror=alert(1)>",
  '<img src="x" onerror="alert(1)"//',
  "<img src=x:alert(alt) onerror=eval(src) alt=0>",
  "<a href=# onclick=alert(1)>x</a>",
  '<div onmouseover="alert(1)">x</div>',
  "<details open ontoggle=alert(1)>",
  "<input autofocus onfocus=alert(1)>",
  "<body onload=alert(1)>",
  "<marquee onstart=alert(1)>x</marquee>",
  "<x-custom onclick=alert(1)>x</x-custom>",
  "<a href=x onmouseover=alert(1) id=y>x</a>",
  // Elements that run code, load other pages or change how the page behaves.
  "<svg onload=alert(1)>",
  "<svg><script>alert(1)</script></svg>",
  "<svg><animate onbegin=alert(1) attributeName=x dur=1s>",
  '<math><a xlink:href="javascript:alert(1)">x</a></math>',
  "<video src=x onerror=alert(1)>",
  "<audio src=x onerror=alert(1)>",
  "<iframe src=javascript:alert(1)></iframe>",
  '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  "<object data=javascript:alert(1)></object>",
  "<embed src=javascript:alert(1)>",
  '<form action="javascript:alert(1)"><button>x</button></form>',
  "<button form=f formaction=javascript:alert(1)>x</button>",
  '<base href="javascript:alert(1)//">',
  '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
  "<link rel=stylesheet href=https://evil.example/x.css>",
  "<style>@import 'https://evil.example/x.css';</style>",
  "<style>*{background:url(javascript:alert(1))}</style>",
  "<template><script>alert(1)</script></template>",
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>">',
  '<picture><source srcset="javascript:alert(1)"><img src=x></picture>',
  // Mutation XSS: markup that a browser re-parses differently after it has been serialised.
  '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;/mglyph&gt;&lt;img&Tab;src=1&Tab;onerror=alert(1)&gt;">',
  '<svg></p><style><a id="</style><img src=1 onerror=alert(1)>">',
  "<form><math><mtext></form><form><mglyph><style></math><img src onerror=alert(1)>",
  "<svg><style><img src=x onerror=alert(1)></style></svg>",
  "<table><td><style></td><img src=x onerror=alert(1)></style>",
  // Inline styles and the app's own styles used against it.
  '<div style="background:url(javascript:alert(1))">x</div>',
  '<div style="position:fixed;inset:0;z-index:99999">overlay</div>',
  '<div class="fixed inset-0 z-50 bg-white">overlay</div>',
  "```ts\n<img src=x onerror=alert(1)>\n```",
  "```html\n<script>alert(1)</script>\n```",
  '```mermaid\nflowchart LR\n  A["<img src=x onerror=alert(1)>"] --> B["<script>alert(1)</script>"]\n```',
  '```mermaid\nflowchart LR\n  click A href "javascript:alert(1)"\n  A --> B\n```',
  "```mermaid\n</code></pre><script>alert(1)</script>\n```",
  '```mermaid\n%%{init: {"securityLevel": "loose"}}%%\nflowchart LR\n  A --> B\n```',
  '<mermaid-diagram onclick="alert(1)">flowchart TD\n A --> B</mermaid-diagram>',
  "<mermaid-diagram><img src=x onerror=alert(1)></mermaid-diagram>",
  '```sh\n<span class="hl hl-l-005cc5" style="position:fixed">x</span>\n```',
  '<a class="markdown-alert markdown-alert-note" href="#">x</a>',
  "<p align=center style=color:red>x</p>",
  // Ids and names that would replace properties of the page.
  "<img name=cookie>",
  "<form id=location></form>",
  "<a id=defaultView name=__proto__>x</a>",
  "<input name=getElementById>",
  "<div id=__next>x</div>",
  "<div id=__NEXT_DATA__>x</div>",
  '<h1 id="constructor">x</h1>',
  '<a href="#x" id="x">x</a>',
  // Addresses that try to reach what the app would not serve, or to leave the repository.
  "![x](../../../etc/passwd.png)",
  "![x](/api/files/assets/banner.svg)",
  "![x](/api/files/../../secret.png)",
  "![x](a.png/../../../x.png)",
  "![x](%2e%2e/%2e%2e/x.png)",
  "![x](..%2fx.png)",
  "![x](.%2e/x.png)",
  "![x](a%2fb.png)",
  "![x](a%00.png)",
  "![x](x)",
  "![x](page.html)",
  "![x](evil.svg?x=<script>alert(1)</script>)",
  "![x](evil.svg#<script>alert(1)</script>)",
  "![x](//evil.example/x.png)",
  "![x](\\\\evil.example\\x.png)",
  "![x](https://example.com/x.png)",
  "![x](https://img.shields.io.evil.example/badge/a-b-red)",
  "![x](https://img.shields.io/github/stars/a/b)",
  "![x](https://img.shields.io/badge/<script>alert(1)</script>-<img src=x onerror=alert(1)>-red)",
  "![x](https://img.shields.io/badge/a-b-red?logo=javascript:alert(1))",
  "![x](https://img.shields.io/static/v1?label=<b>&message=<script>alert(1)</script>&color=red)",
  "<img src='https://img.shields.io/badge/a-b-red' onerror=alert(1)>",
  "<img src=a.png srcset='https://evil.example/x.png 2x' onerror=alert(1)>",
  "<img src=a.png longdesc='https://evil.example/x'>",
  "[x](../../../outside.md)",
  "[x](//evil.example/x.md)",
  "[x](\\\\evil.example\\x.md)",
  "[x](other.md#<script>alert(1)</script>)",
  "[x](other.md#' onmouseover='alert(1))",
  "[x](other.md?x=<script>alert(1)</script>)",
  "[x](..%2fplans%2fp%2fother.md)",
  "[x](%2e%2e/%2e%2e/README.md)",
  "[x](/view/../../etc/passwd)",
  "[x](/conventions)",
  "[x](/api/files/assets/banner.svg)",
  "[x](/README.md#<img src=x onerror=alert(1)>)",
  "[x](page.html)",
  "[x](evil.svg)",
  "[x](a b.md)",
  "[x](<a b.md>)",
  // Text that only looks like markup.
  "&#60;script&#62;alert(1)&#60;/script&#62;",
  "&lt;script&gt;alert(1)&lt;/script&gt;",
  "`<script>alert(1)</script>`",
  "```html\n<script>alert(1)</script>\n```",
  "    <script>alert(1)</script>",
  "\\<script>alert(1)\\</script>",
  "Text[^1]\n\n[^1]: <script>alert(1)</script>",
  '[^"><script>alert(1)</script>]: x',
  "- [x] <img src=x onerror=alert(1)>",
  "| a |\n|---|\n| <img src=x onerror=alert(1)> |",
  "# <img src=x onerror=alert(1)>",
  "[<img src=x onerror=alert(1)>](https://example.com)",
  "<details><summary><img src=x onerror=alert(1)></summary>x</details>",
];

/** Ways to put a vector into a document, so it meets every part of the Markdown grammar. */
const CONTEXTS: [string, (vector: string) => string][] = [
  ["on its own", (v) => v],
  ["in a paragraph", (v) => `Some text ${v} more text`],
  ["after a blank line", (v) => `# Heading\n\n${v}\n\nAfter`],
  [
    "in a quote",
    (v) =>
      v
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n"),
  ],
  [
    "in an alert",
    (v) =>
      `> [!NOTE]\n${v
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n")}`,
  ],
  ["in a list", (v) => `- ${v.split("\n").join("\n  ")}`],
  ["in a table", (v) => `| h |\n|---|\n| ${v.replace(/\n/g, " ")} |`],
  ["in a heading", (v) => `# ${v.replace(/\n/g, " ")}`],
  ["in emphasis", (v) => `**${v.replace(/\n/g, " ")}**`],
  ["in link text", (v) => `[${v.replace(/\n/g, " ")}](https://example.com)`],
  ["in image alt text", (v) => `![${v.replace(/\n/g, " ")}](https://example.com/a.png)`],
  [
    "in details",
    (v) => `<details><summary>${v.replace(/\n/g, " ")}</summary>\n\n${v}\n\n</details>`,
  ],
  ["after front matter", (v) => `---\ntitle: x\n---\n${v}`],
];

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
