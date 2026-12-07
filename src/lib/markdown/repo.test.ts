/**
 * @file Tests for resolving relative addresses, drawing badges, and what links and images in a
 * document become. The repository is made up. The attacks on these have a place in the XSS suite.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BADGE_COLOURS, badgeColour, parseBadge } from "./badges";
import type { RepoContext } from "./context";
import { renderMarkdown } from "./render";
import { resolveRepoPath, splitTarget } from "./repo-paths";

const GITHUB = "https://github.com/example-owner/example-plans/blob/abc";

/**
 * Where a file is on GitHub in the made-up repository.
 * @param path - The file's path.
 * @returns The address.
 */
const githubUrl = (path: string): string => `${GITHUB}/${path}`;

const context: RepoContext = {
  documentPath: "plans/alpha/2026-01-02-doc.md",
  files: new Set([
    "README.md",
    "INDEX.md",
    "plans/alpha/2026-01-02-doc.md",
    "plans/alpha/2026-01-01-other.md",
    "plans/beta/2026-01-03-third.md",
    "docs/alpha/notes.md",
    "templates/plan.md",
    "assets/banner.svg",
    "plans/alpha/pic one.png",
    "plans/alpha/script.js",
    "plans/alpha/page.html",
  ]),
  entries: new Set([
    "plans/alpha/2026-01-02-doc.md",
    "plans/alpha/2026-01-01-other.md",
    "plans/beta/2026-01-03-third.md",
    "docs/alpha/notes.md",
  ]),
  githubUrl,
};

/**
 * Renders Markdown in the made-up repository to HTML text.
 * @param source - The Markdown.
 * @returns The HTML.
 */
const html = (source: string): string =>
  renderToStaticMarkup(renderMarkdown(source, context).content);

describe("splitTarget", () => {
  it.each([
    ["a.md", { path: "a.md", fragment: "" }],
    ["./a.md#top", { path: "./a.md", fragment: "top" }],
    ["a.md?x=1#top", { path: "a.md", fragment: "top" }],
    ["a.md#top?not-a-query", { path: "a.md", fragment: "top?not-a-query" }],
    ["#top", { path: "", fragment: "top" }],
    ["?x=1", { path: "", fragment: "" }],
    ["", { path: "", fragment: "" }],
  ])("splits %j", (address, expected) => {
    expect(splitTarget(address)).toEqual(expected);
  });
});

describe("resolveRepoPath", () => {
  const doc = "plans/alpha/2026-01-02-doc.md";

  it.each([
    ["other.md", "plans/alpha/other.md"],
    ["./other.md", "plans/alpha/other.md"],
    ["../beta/third.md", "plans/beta/third.md"],
    ["../../README.md", "README.md"],
    ["/README.md", "README.md"],
    ["/docs/alpha/notes.md", "docs/alpha/notes.md"],
    ["a//b.md", "plans/alpha/a/b.md"],
    ["a/./b.md", "plans/alpha/a/b.md"],
    ["a/../b.md", "plans/alpha/b.md"],
    ["pic%20one.png", "plans/alpha/pic one.png"],
    ["%C3%BCn%C3%AF.md", "plans/alpha/ünï.md"],
  ])("resolves %j to %j", (address, expected) => {
    expect(resolveRepoPath(doc, address)).toBe(expected);
  });

  it.each([
    ["nothing", ""],
    ["a folder", "plans/alpha/"],
    ["a protocol-relative address", "//evil.example/x.png"],
    ["one level too many", "../../../x.md"],
    ["a way out from the root", "/../x.md"],
    ["a root with nothing in it", "/"],
    ["an encoded dot-dot", "%2e%2e/%2e%2e/x.md"],
    ["a half-encoded dot-dot", ".%2e/x.md"],
    ["an encoded slash", "a%2Fb.md"],
    ["an encoded backslash", "a%5Cb.md"],
    ["a backslash", "a\\b.md"],
    ["an encoded control character", "a%00b.md"],
    ["an encoding that is not valid", "%E0%A4%A.md"],
    ["a name that is too long", `${"a".repeat(300)}.md`],
  ])("refuses %s", (_, address) => {
    expect(resolveRepoPath(doc, address)).toBeNull();
  });

  it("never gives a path that leaves the repository or holds a dot part", () => {
    const risky = [
      "..",
      "../..",
      "a/../..",
      "a/../../b",
      "./..",
      "%2e",
      "%2E%2E",
      "..%2f",
      "a/%2e%2e/%2e%2e/b",
    ];
    for (const address of risky) {
      const path = resolveRepoPath("a.md", address);

      expect(path === null || !path.split("/").some((part) => part === ".." || part === ".")).toBe(
        true,
      );
    }
  });
});

describe("parseBadge", () => {
  /**
   * Reads a badge from an address.
   * @param address - The address.
   * @returns The badge, or null.
   */
  const badge = (address: string) => parseBadge(new URL(address));

  it.each([
    [
      "https://img.shields.io/badge/status-active-2EA043",
      { label: "status", message: "active", colour: "brightgreen" },
    ],
    [
      "https://img.shields.io/badge/status-active-2EA043.svg",
      { label: "status", message: "active", colour: "brightgreen" },
    ],
    ["https://img.shields.io/badge/-draft-6E7781", { label: "", message: "draft", colour: "gray" }],
    [
      "https://img.shields.io/badge/visibility-private-24292f?logo=github",
      { label: "visibility", message: "private", colour: "black" },
    ],
    [
      "https://img.shields.io/badge/just%20text-blue",
      { label: "", message: "just text", colour: "blue" },
    ],
    ["https://img.shields.io/badge/only-text", { label: "", message: "only", colour: "lightgrey" }],
    [
      "https://img.shields.io/badge/a__b--c_d-e--f-red",
      { label: "a_b-c d", message: "e-f", colour: "red" },
    ],
    [
      "https://img.shields.io/badge/label-one-two-orange",
      { label: "label", message: "one-two", colour: "orange" },
    ],
    [
      "https://img.shields.io/static/v1?label=build&message=passing&color=success",
      { label: "build", message: "passing", colour: "brightgreen" },
    ],
  ])("draws %s", (address, expected) => {
    expect(badge(address)).toEqual(expected);
  });

  it.each([
    ["another host", "https://shields.example/badge/a-b-red"],
    ["a look-alike host", "https://img.shields.io.evil.example/badge/a-b-red"],
    [
      "a badge that asks a service for its value",
      "https://img.shields.io/github/stars/example/repo",
    ],
    ["plain HTTP", "http://img.shields.io/badge/a-b-red"],
    ["no message", "https://img.shields.io/badge/-"],
    ["an empty message", "https://img.shields.io/static/v1?label=a&message="],
    ["an encoding that is not valid", "https://img.shields.io/badge/%E0%A4%A-b-red"],
  ])("does not draw %s", (_, address) => {
    expect(badge(address)).toBeNull();
  });

  it("cuts long text and removes control characters", () => {
    const drawn = badge(`https://img.shields.io/badge/${"x".repeat(200)}-a%00b%0Ac-red`);

    expect(drawn?.label).toHaveLength(60);
    expect(drawn?.message).toBe("abc");
  });
});

describe("badgeColour", () => {
  it.each([
    ["brightgreen", "brightgreen"],
    ["BrightGreen", "brightgreen"],
    ["success", "brightgreen"],
    ["important", "orange"],
    ["critical", "red"],
    ["grey", "lightgrey"],
    ["inactive", "lightgrey"],
    ["not-a-colour", "lightgrey"],
    ["", "lightgrey"],
    ["F00", "red"],
    ["#1F6FEB", "blue"],
    ["000000", "black"],
  ])("gives %j the colour %j", (value, expected) => {
    expect(badgeColour(value)).toBe(expected);
  });

  it("only ever picks a colour the stylesheet has", () => {
    for (let n = 0; n < 4096; n += 37) {
      expect(Object.keys(BADGE_COLOURS)).toContain(badgeColour(n.toString(16).padStart(6, "0")));
    }
  });
});

describe("links to files of the repository", () => {
  it("point other documents at their pages, from the folder the document is in", () => {
    const out = html(
      "[a](2026-01-01-other.md) [b](../beta/2026-01-03-third.md) [c](/docs/alpha/notes.md)",
    );

    expect(out).toContain('href="/view/plans/alpha/2026-01-01-other.md"');
    expect(out).toContain('href="/view/plans/beta/2026-01-03-third.md"');
    expect(out).toContain('href="/view/docs/alpha/notes.md"');
    expect(out).not.toContain("_blank");
  });

  it("point the README at the Conventions page", () => {
    expect(html("[x](../../README.md) [y](/README.md#Layout)")).toContain('href="/conventions"');
    expect(html("[y](/README.md#Layout)")).toContain('href="/conventions#user-content-layout"');
  });

  it("make a fragment match the ids of the headings of the page they lead to", () => {
    const out = html("[a](2026-01-01-other.md#Plan%20Lifecycle) [b](2026-01-01-other.md#C#)");

    expect(out).toContain(
      'href="/view/plans/alpha/2026-01-01-other.md#user-content-plan%20lifecycle"',
    );
    expect(out).toContain("#user-content-c%23");
  });

  it("send other files of the repository to GitHub, in a new tab, at the commit that was read", () => {
    const out = html("[a](../../INDEX.md) [b](/templates/plan.md#L10) [c](script.js)");

    expect(out).toContain(
      `href="${GITHUB}/INDEX.md" target="_blank" rel="noopener noreferrer nofollow"`,
    );
    expect(out).toContain(`href="${GITHUB}/templates/plan.md"`);
    expect(out).toContain(`href="${GITHUB}/plans/alpha/script.js"`);
  });

  it("go nowhere when the file is not in the repository, is a folder, or leaves it", () => {
    const out = html(
      "[a](missing.md) [b](../) [c](../../../outside.md) [d](//evil.example/x) [e](?x=1) [f](%2e%2e/%2e%2e/x.md)",
    );

    expect(out).not.toMatch(/href=/);
    expect(out.match(/<a class="markdown-dead-link">/g)).toHaveLength(6);
  });

  it("leave links to the same page, other sites and mail as they are", () => {
    const out = html("[a](#top) [b](https://example.com/x.md) [c](mailto:a@example.com)");

    expect(out).toContain('href="#user-content-top"');
    expect(out).toContain('href="https://example.com/x.md"');
    expect(out).toContain('href="mailto:a@example.com"');
  });

  it("refuse a link to a file that exists only in the sense of a path trick", () => {
    expect(html("[x](a/../../alpha/2026-01-01-other.md)")).toContain(
      'href="/view/plans/alpha/2026-01-01-other.md"',
    );
    expect(html("[x](..%2Falpha%2F2026-01-01-other.md)")).not.toContain("href=");
  });
});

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
