/**
 * @file Tests for what the images in a document become: pictures served by the app, badges the
 * app draws itself, or plain text. The repository is made up. The attacks on these have a place
 * in the XSS suite.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { context } from "@/test/markdown";

import type { RepoContext } from "@/lib/markdown/context";
import { renderMarkdown } from "./markdown";

/**
 * Renders Markdown in the made-up repository to HTML text.
 * @param source - The Markdown.
 * @returns The HTML.
 */
const html = (source: string): string =>
  renderToStaticMarkup(renderMarkdown(source, context).content);

describe("images", () => {
  it("serve an image of the repository through the app, from the folder the document is in", () => {
    const out = html("![a](pic%20one.png) ![b](/assets/banner.svg) ![c](../../assets/banner.svg)");

    expect(out).toContain('src="/api/files/plans/alpha/pic%20one.png"');
    expect(out.match(/src="\/api\/files\/assets\/banner\.svg"/g)).toHaveLength(2);
    expect(out).toContain('loading="lazy"');
  });

  it("keep the alt text and the other attributes the sanitiser allows", () => {
    const out = html('<img src="/assets/banner.svg" alt="The banner" width="100%" title="Hello">');

    expect(out).toContain('alt="The banner"');
    expect(out).toContain('width="100%"');
    expect(out).toContain('title="Hello"');
  });

  it("show the alt text of an image that is not shown, and never ask another site for it", () => {
    const out = html(
      [
        "![remote](https://example.com/a.png)",
        "![relative](missing.png)",
        "![not an image](script.js)",
        "![a page](page.html)",
        "![outside](../../../x.png)",
        "![protocol relative](//evil.example/x.png)",
        "![data](data:image/png;base64,AAAA)",
        "![](https://example.com/b.png)",
        "<img src=''>",
        "<img>",
      ].join("\n\n"),
    );

    expect(out).not.toMatch(/<img|src=/);
    expect(out.match(/<span class="markdown-image-blocked">/g)).toHaveLength(10);
    for (const alt of [
      "remote",
      "relative",
      "not an image",
      "a page",
      "outside",
      "protocol relative",
      "data",
    ]) {
      expect(out).toContain(`>${alt}</span>`);
    }
    expect(out.match(/>image<\/span>/g)).toHaveLength(3);
  });

  it("serve only the kinds of image the app knows, whatever the case of the extension", () => {
    const upper: RepoContext = {
      ...context,
      files: new Set(
        ["a.PNG", "b.Svg", "c.exe", "d", "e.png.html"].map((name) => `plans/alpha/${name}`),
      ),
    };
    const out = renderToStaticMarkup(
      renderMarkdown("![a](a.PNG) ![b](b.Svg) ![c](c.exe) ![d](d) ![e](e.png.html)", upper).content,
    );

    expect(out).toContain("/api/files/plans/alpha/a.PNG");
    expect(out).toContain("/api/files/plans/alpha/b.Svg");
    expect(out.match(/<img/g)).toHaveLength(2);
    expect(out.match(/markdown-image-blocked/g)).toHaveLength(3);
  });

  it("replace an image that is a link's only content, and keep the link", () => {
    const out = html("[![remote](https://example.com/a.png)](2026-01-01-other.md)");

    expect(out).toContain(
      '<a href="/view/plans/alpha/2026-01-01-other.md"><span class="markdown-image-blocked">remote</span></a>',
    );
  });
});

describe("badges in a document", () => {
  it("are drawn by the app, without a request to the badge service", () => {
    const out = html(
      "![Format: Markdown](https://img.shields.io/badge/format-Markdown-000000?logo=markdown) ![draft](https://img.shields.io/badge/-draft-6E7781)",
    );

    expect(out).toContain(
      '<span class="markdown-badge"><span class="markdown-badge-label">format</span><span class="markdown-badge-message markdown-badge-colour-black">Markdown</span></span>',
    );
    expect(out).toContain(
      '<span class="markdown-badge"><span class="markdown-badge-message markdown-badge-colour-gray">draft</span></span>',
    );
    expect(out).not.toMatch(/img|shields|src=/);
  });

  it("show a badge's text as text, never as markup", () => {
    const out = html(
      "![x](https://img.shields.io/badge/%3Cscript%3Ealert(1)%3C%2Fscript%3E-%3Cb%3Ex%3C%2Fb%3E-red)",
    );

    expect(out).not.toMatch(/<script|<b>/i);
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("are shown as alt text when the badge has to ask a service for its value", () => {
    const out = html("![stars](https://img.shields.io/github/stars/example/repo)");

    expect(out).toContain('<span class="markdown-image-blocked">stars</span>');
  });

  it("work inside a link, and in raw HTML", () => {
    const out = html(
      '<a href="https://example.com"><img src="https://img.shields.io/badge/a-b-blue" alt="x"></a>',
    );

    expect(out).toContain("markdown-badge-colour-blue");
    expect(out).toContain('href="https://example.com"');
  });
});
