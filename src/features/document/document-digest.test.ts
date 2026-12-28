/**
 * @file Tests for the digest at the top of a document: the summary and the task progress, shown
 * only when the document has something to show, and never as markup of the file's own.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { renderMarkdown } from "@/components/markdown/markdown";
import { hasLink, html } from "@/test/render";

import { DocumentDigest } from "./document-digest";

/**
 * Renders the digest of some Markdown.
 * @param markdown - The document.
 * @returns The HTML.
 */
const digestOf = (markdown: string): string =>
  html(createElement(DocumentDigest, { digest: renderMarkdown(markdown).digest }));

describe("DocumentDigest", () => {
  const plan =
    "# Plan\n\n## Summary\n\nShort version.\n\n## Phase one\n\n- [x] a\n- [ ] b\n\n## Phase two\n\n- [ ] c\n- [ ] d\n";

  it("shows the summary, the overall progress and the progress of each section", () => {
    const out = digestOf(plan);

    expect(out).toContain("Short version.");
    expect(out).toContain("25% of tasks done");
    expect(out).toContain("1 of 4");
    expect(hasLink(out, "#user-content-phase-one", "Phase one")).toBe(true);
    expect(out).toContain('aria-label="Tasks done in Phase two"');
    expect(out).toContain("0 of 2");
  });

  it("is closed, with the overall progress in the part that is always shown", () => {
    const out = digestOf(plan);

    expect(out).toMatch(/<details [^>]*>\s*<summary/);
    expect(out).not.toMatch(/<details [^>]*\bopen\b/);
    expect(out.indexOf("25% of tasks done")).toBeLessThan(out.indexOf("</summary>"));
    expect(out.indexOf("Short version.")).toBeGreaterThan(out.indexOf("</summary>"));
  });

  it("shows only the summary when there are no tasks, and only the progress when there is no summary", () => {
    const summaryOnly = digestOf("## Summary\n\nJust this.\n");
    const tasksOnly = digestOf("## Plan\n\n- [x] a\n");

    expect(summaryOnly).toContain("Just this.");
    expect(summaryOnly).not.toContain("of tasks done");
    expect(tasksOnly).toContain("100% of tasks done");
    expect(tasksOnly).not.toContain("markdown-body");
  });

  it("is not there at all when the document has neither", () => {
    expect(digestOf("# Title\n\nJust text.\n")).toBe("");
  });

  it("shows nothing from the file as markup of its own", () => {
    const out = digestOf(
      '## Summary\n\n<img src=x onerror="alert(1)"> <script>alert(2)</script> [x](javascript:alert(3))\n\n## <b>Bold</b> <i>part</i>\n\n- [ ] a\n',
    );

    expect(out).not.toContain("onerror");
    expect(out).not.toContain("<script");
    expect(out).not.toContain("javascript:");
    expect(out).toContain("Bold part</a>");
  });

  it("does not repeat an id from the body, because an id must be unique", () => {
    const { content, digest } = renderMarkdown("## Summary\n\n### Inner\n\nText\n");
    const ids = [...html(content).matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    const digestIds = [
      ...html(createElement(DocumentDigest, { digest })).matchAll(/ id="([^"]+)"/g),
    ].map((match) => match[1]);

    expect(ids).toContain("user-content-inner");
    expect(digestIds).toEqual([]);
  });
});

describe("DocumentDigest with a summary from the front matter", () => {
  /**
   * Renders the digest of some Markdown with a summary from the front matter.
   * @param markdown - The document.
   * @param summary - The entry's summary.
   * @returns The HTML.
   */
  const withSummary = (markdown: string, summary: string): string =>
    html(createElement(DocumentDigest, { digest: renderMarkdown(markdown).digest, summary }));

  it("shows it when the document has no Summary section, and nothing else is needed", () => {
    const out = withSummary("# Title\n\nJust text.\n", "A short note.");

    expect(out).toContain("A short note.");
  });

  it("leaves it to the Summary section when the document has one", () => {
    const out = withSummary("## Summary\n\nFrom the section.\n", "From the field.");

    expect(out).toContain("From the section.");
    expect(out).not.toContain("From the field.");
  });

  it("shows it as text, never as markup", () => {
    const out = withSummary("# Title\n", '<img src=x onerror="alert(1)">');

    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;img");
  });
});
