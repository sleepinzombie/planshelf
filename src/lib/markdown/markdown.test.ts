/**
 * @file Tests for how Markdown is rendered: GitHub's extensions, anchors, links, and what the
 * sanitiser keeps and removes. The attacks have a suite of their own in `xss.test.ts`.
 */

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { RepoContext } from "./context";
import { Markdown, renderMarkdown } from "./render";

/**
 * Renders Markdown to HTML text.
 * @param source - The Markdown, which may start with front matter.
 * @returns The HTML.
 */
const html = (source: string): string => renderToStaticMarkup(createElement(Markdown, { source }));

/**
 * Where a file is on GitHub in the made-up repository.
 * @param path - The file's path.
 * @returns The address.
 */
const githubUrl = (path: string): string =>
  `https://github.com/example-owner/example-plans/blob/abc/${path}`;

/**
 * A repository for a document to be rendered in. The document is `plans/p/doc.md`.
 * @param parts - What the repository holds.
 * @param parts.files - The path of every file.
 * @param parts.entries - The path of every plan and doc, which have pages of their own.
 * @returns The context.
 */
const repo = (parts: { files?: string[]; entries?: string[] } = {}): RepoContext => ({
  documentPath: "plans/p/doc.md",
  files: new Set([...(parts.files ?? []), ...(parts.entries ?? [])]),
  entries: new Set(parts.entries ?? []),
  githubUrl,
});

/**
 * Renders Markdown in a repository to HTML text.
 * @param source - The Markdown.
 * @param context - The repository the document is in.
 * @returns The HTML.
 */
const htmlIn = (source: string, context: RepoContext): string =>
  renderToStaticMarkup(renderMarkdown(source, context).content);

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  vi.doUnmock("./processor");
});

describe("GitHub flavoured Markdown", () => {
  it("renders headings, emphasis, code and lists", () => {
    const out = html(
      "# Title\n\nSome *emphasis*, **strong**, `code` and ~~strike~~.\n\n1. one\n2. two\n",
    );

    expect(out).toContain('<h1 id="user-content-title">Title</h1>');
    expect(out).toContain("<em>emphasis</em>");
    expect(out).toContain("<strong>strong</strong>");
    expect(out).toContain("<code>code</code>");
    expect(out).toContain("<del>strike</del>");
    expect(out).toContain("<ol>");
  });

  it("renders tables with their alignment as an attribute, never an inline style", () => {
    const out = html("| a | b | c |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n");

    expect(out).toContain("<table>");
    expect(out).toContain('<th align="center">b</th>');
    expect(out).toContain('<td align="right">3</td>');
    expect(out).not.toContain("style=");
  });

  it("renders task lists as disabled checkboxes", () => {
    const out = html("- [x] done\n- [ ] to do\n");

    expect(out).toContain('<ul class="contains-task-list">');
    expect(out).toContain('<li class="task-list-item">');
    expect(out).toContain('<input type="checkbox" disabled="" checked=""/>');
    expect(out).toContain('<input type="checkbox" disabled=""/>');
  });

  it("renders footnotes with matching, prefixed ids", () => {
    const out = html("Text[^1].\n\n[^1]: The note.\n");

    expect(out).toContain('href="#user-content-fn-1"');
    expect(out).toContain('id="user-content-fnref-1"');
    expect(out).toContain('<li id="user-content-fn-1">');
    expect(out).toContain('href="#user-content-fnref-1"');
  });

  it("autolinks bare URLs", () => {
    expect(html("See https://example.com/page now.")).toContain(
      '<a href="https://example.com/page" target="_blank" rel="noopener noreferrer nofollow">https://example.com/page</a>',
    );
  });

  it("keeps the raw HTML GitHub allows, such as details and summary", () => {
    const out = html("<details><summary>More</summary>\n\nHidden *text*.\n\n</details>\n");

    expect(out).toContain("<details><summary>More</summary>");
    expect(out).toContain("<p>Hidden <em>text</em>.</p>");
  });

  it("marks the language of a code block and colours it", () => {
    const out = html("```ts\nconst a = 1;\n```\n");

    expect(out).toContain('<pre><code class="language-ts"><span class="hl ');
    expect(out).toContain(">const</span>");
  });

  it("keeps the language of a code block it cannot colour", () => {
    const out = html("```nosuchlanguage\nconst a = 1;\n```\n");

    expect(out).toContain('<pre><code class="language-nosuchlanguage">const a = 1;\n</code></pre>');
  });
});

describe("alerts", () => {
  it.each([
    ["NOTE", "note", "Note"],
    ["TIP", "tip", "Tip"],
    ["IMPORTANT", "important", "Important"],
    ["WARNING", "warning", "Warning"],
    ["CAUTION", "caution", "Caution"],
    ["note", "note", "Note"],
  ])("renders > [!%s] as a %s alert", (marker, kind, title) => {
    const out = html(`> [!${marker}]\n> Useful **info**.\n`);

    expect(out).toContain(`<div class="markdown-alert markdown-alert-${kind}">`);
    expect(out).toContain(`<p class="markdown-alert-title">${title}</p>`);
    expect(out).toContain("<p>Useful <strong>info</strong>.</p>");
    expect(out).not.toContain("[!");
  });

  it("renders an alert that is only its marker", () => {
    const out = html("> [!WARNING]\n");

    expect(out).toContain(
      '<div class="markdown-alert markdown-alert-warning"><p class="markdown-alert-title">Warning</p>',
    );
    expect(out).not.toContain("[!");
  });

  it("leaves an ordinary quote, and an unknown marker, as they are", () => {
    expect(html("> A quote\n")).toContain("<blockquote>");
    expect(html("> [!UNKNOWN]\n> text\n")).toContain("<blockquote>");
    expect(html("> text [!NOTE]\n")).toContain("<blockquote>");
  });

  it("cannot be forged with the classes of raw HTML, because classes are removed", () => {
    const out = html('<div class="markdown-alert markdown-alert-caution">fake</div>');

    expect(out).toContain("<div>fake</div>");
    expect(out).not.toContain("markdown-alert");
  });
});

describe("anchors", () => {
  it("gives headings GitHub's ids, with a counter for repeats", () => {
    const out = html(
      "# Plan lifecycle\n\n## Plan lifecycle\n\n### Plan lifecycle\n\n## C# & more?\n",
    );

    expect(out).toContain('id="user-content-plan-lifecycle"');
    expect(out).toContain('id="user-content-plan-lifecycle-1"');
    expect(out).toContain('id="user-content-plan-lifecycle-2"');
    expect(out).toContain('id="user-content-c--more"');
  });

  it("reads the text of a heading through its emphasis and code", () => {
    expect(html("## A *bold* `move`\n")).toContain('id="user-content-a-bold-move"');
  });

  it("points in-page links at the prefixed ids, whatever the case of the link", () => {
    const out = html(
      "# Plan lifecycle\n\n[a](#plan-lifecycle) [b](#Plan-Lifecycle) [c](#plan%2Dlifecycle)\n",
    );

    expect(out.match(/href="#user-content-plan-lifecycle"/g)).toHaveLength(3);
  });

  it("keeps a link to a missing target inert but consistent, even when it is not valid encoding", () => {
    expect(html("[x](#nowhere)")).toContain('href="#user-content-nowhere"');
    // The Markdown parser itself turns the stray % into %25, and decoding that still fails.
    expect(html("[x](#%E0%A4%A)")).toContain('href="#user-content-%E0%A4%25A"');
  });

  it("keeps an id a file wrote itself, with the prefix that stops it clobbering the page", () => {
    const out = html('<h2 id="custom">Heading</h2>\n\n<a name="cookie">anchor</a> [x](#custom)\n');

    expect(out).toContain('<h2 id="user-content-custom">Heading</h2>');
    expect(out).toContain('name="user-content-cookie"');
    expect(out).toContain('href="#user-content-custom"');
  });
});

describe("links and images", () => {
  it("opens links to other sites in a new tab that cannot reach back", () => {
    const out = html(
      "[a](https://example.com) [b](http://example.com) [c](mailto:a@example.com) [d](#top)",
    );

    expect(out.match(/target="_blank" rel="noopener noreferrer nofollow"/g)).toHaveLength(2);
    expect(out).toContain('<a href="mailto:a@example.com">c</a>');
  });

  it("loads the images it keeps lazily, so React adds no preload hint to the page head", () => {
    const out = htmlIn(
      "![alt](./a.png)\n\n<img src='./b.png' width='20'>",
      repo({ files: ["plans/p/a.png", "plans/p/b.png"] }),
    );

    expect(out).not.toContain("<link");
    expect(out.match(/loading="lazy" decoding="async"/g)).toHaveLength(2);
    expect(out).toContain('width="20"');
    expect(out).toContain('src="/api/files/plans/p/a.png"');
  });

  it("removes picture and source, whose srcset is a list of URLs nobody checks", () => {
    const out = htmlIn(
      '<picture><source srcset="https://example.com/a.png"><img src="./b.png"></picture>',
      repo({ files: ["plans/p/b.png"] }),
    );

    expect(out).not.toMatch(/picture|source|srcset/i);
    expect(out).toContain("<img");
  });
});

describe("front matter and failures", () => {
  it("does not show the front matter", () => {
    const out = html("---\ntitle: Example: one\nstatus: draft\n---\n# Body\n");

    expect(out).toContain('<h1 id="user-content-body">Body</h1>');
    expect(out).not.toContain("Example");
    expect(out).not.toContain("status");
  });

  it("shows the text as it is, escaped, when the Markdown cannot be processed", async () => {
    vi.doMock("./processor", () => ({
      /**
       * Fails the way a stack that is too deep does.
       * @throws {RangeError} Always.
       */
      markdownToHast: () => {
        throw new RangeError("Maximum call stack size exceeded");
      },
    }));
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const { Markdown: Fallback } = await import("./render");

    const out = renderToStaticMarkup(createElement(Fallback, { source: "# <b>secret</b> title" }));

    expect(out).toContain("<pre># &lt;b&gt;secret&lt;/b&gt; title</pre>");
    expect(out).toContain("could not be rendered");
    expect(errorLog).toHaveBeenCalledWith(
      "Markdown: a file could not be rendered, so it is shown as plain text.",
    );
  });

  // Rendering a nested list takes far more than twice as long when it is twice as deep, so the
  // depth is kept to what a slow CI runner finishes comfortably, and the time limit is explicit.
  it("survives text nested far deeper than any real file", () => {
    const nested = [`${">".repeat(5000)} deep`, `${"- ".repeat(1000)}deep`, "[".repeat(20000)];

    for (const source of nested) {
      expect(() => html(source)).not.toThrow();
    }
  }, 30_000);
});
