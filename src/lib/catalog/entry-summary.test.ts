/**
 * @file Tests for finding an entry's summary: the front matter field first, then the first
 * paragraph of the Summary section, flattened to plain text and cut to a length that fits a list.
 * The files are made up.
 */

import { describe, expect, it } from "vitest";

import { MAX_SUMMARY_LENGTH, entrySummary, shorten } from "./entry-summary";

describe("entrySummary", () => {
  it("prefers the front matter field over the Summary section", () => {
    expect(entrySummary("From the field.", "## Summary\n\nFrom the section.\n")).toBe(
      "From the field.",
    );
  });

  it("falls back to the first paragraph of the Summary section, joined into one line", () => {
    const text =
      "---\ntitle: T\n---\n# T\n\n## Summary\n\nFirst line\nsecond line.\n\nSecond paragraph.\n\n## Next\n";

    expect(entrySummary(undefined, text)).toBe("First line second line.");
  });

  it("finds the heading at any level and in any case, and the file with Windows line endings", () => {
    expect(entrySummary(undefined, "### SUMMARY ###\r\n\r\nShort.\r\n")).toBe("Short.");
  });

  it("stops at the next heading even with no blank line before it", () => {
    expect(entrySummary(undefined, "## Summary\nBefore.\n## Context\nAfter.\n")).toBe("Before.");
  });

  it("flattens Markdown to plain text", () => {
    const text =
      "## Summary\n\n> Use **bold**, *italic*, ~~gone~~, `code` and snake_case_name with [a link](https://example.com/x) and ![alt text](a.png), <b>tags</b>.\n";

    expect(entrySummary(undefined, text)).toBe(
      "Use bold, italic, gone, code and snake_case_name with a link and alt text, tags.",
    );
  });

  it("leaves nothing that starts a tag, even one that is never closed or runs over two lines", () => {
    const text = "## Summary\n\nBefore <img\nsrc=x onerror=alert(1)> <<b>i>mid</<b>i> end <script";

    const out = entrySummary(undefined, text);

    expect(out).not.toMatch(/<\s*\/?\s*[a-z!?]/i);
    expect(out).toContain("Before");
    expect(out).toContain("mid");
    expect(out).not.toContain("onerror");
  });

  it("removes a tag that only forms once another one is taken out", () => {
    expect(entrySummary(undefined, "## Summary\n\nA <<b>script>alert(1) B\n")).toBe("A alert(1) B");
  });

  it("keeps a less-than sign that does not start a tag", () => {
    expect(entrySummary(undefined, "## Summary\n\nWhen a < b and 2<3 holds.\n")).toBe(
      "When a < b and 2<3 holds.",
    );
  });

  it("drops the markers of a list and of its checkboxes", () => {
    expect(entrySummary(undefined, "## Summary\n\n- [x] one\n- two\n")).toBe("one two");
  });

  it("has no summary when the section is missing or empty, or starts with something that is not prose", () => {
    expect(entrySummary(undefined, "## Plan\n\nText.\n")).toBe("");
    expect(entrySummary(undefined, "## Summary\n\n## Plan\n\nText.\n")).toBe("");
    expect(entrySummary(undefined, "## Summary\n\n| a | b |\n| - | - |\n")).toBe("");
    expect(entrySummary(undefined, "## Summary\n\n```\ncode\n```\n")).toBe("");
    expect(entrySummary(undefined, "")).toBe("");
  });

  it("ignores a Summary heading inside a code fence", () => {
    const text = "```md\n## Summary\n\nNot this.\n```\n\n## Summary\n\nThis.\n";

    expect(entrySummary(undefined, text)).toBe("This.");
  });

  it("does not read a block scalar indicator as the summary", () => {
    expect(entrySummary(">", "## Summary\n\nFrom the section.\n")).toBe("From the section.");
    expect(entrySummary("|-", "")).toBe("");
  });

  it("leaves what a file writes in the front matter as it is, apart from the length", () => {
    expect(entrySummary("Uses <b>tags</b> & *stars*", "")).toBe("Uses <b>tags</b> & *stars*");
  });
});

describe("shorten", () => {
  it("leaves a short text alone and collapses white space", () => {
    expect(shorten("  One.\n\n  Two.  ")).toBe("One. Two.");
  });

  it("cuts a long text at the end of the last sentence that fits", () => {
    const sentence = "This sentence is about forty characters.";
    const text = `${sentence} ${sentence} ${sentence} ${sentence} ${sentence} ${sentence}`;

    expect(shorten(text)).toBe(`${sentence} ${sentence} ${sentence} ${sentence}`);
  });

  it("cuts at a word with an ellipsis when no sentence ends near the end", () => {
    const out = shorten("word ".repeat(100));

    expect(out.endsWith("word…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(MAX_SUMMARY_LENGTH + 1);
  });

  it("cuts a text with no spaces at the limit", () => {
    expect(shorten("x".repeat(500))).toBe(`${"x".repeat(MAX_SUMMARY_LENGTH)}…`);
  });
});
