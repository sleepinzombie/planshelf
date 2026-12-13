/**
 * @file Tests for what the links in a document become: routes of the app, links to GitHub, or
 * plain text. The repository is made up. The attacks on these have a place in the XSS suite.
 */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GITHUB, context } from "@/test/markdown";

import { renderMarkdown } from "./markdown";

/**
 * Renders Markdown in the made-up repository to HTML text.
 * @param source - The Markdown.
 * @returns The HTML.
 */
const html = (source: string): string =>
  renderToStaticMarkup(renderMarkdown(source, context).content);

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
