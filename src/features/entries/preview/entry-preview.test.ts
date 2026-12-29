/**
 * @file Tests for what the preview beside the list says about an entry, rendered with made-up text.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { NO_REPO } from "@/lib/markdown/context";
import { entry } from "@/test/entries";
import { hasLink, html } from "@/test/render";

import { EntryPreview } from "./entry-preview";

const PATH = "plans/alpha/2026-01-01-a.md";

/**
 * Renders the preview of a made-up plan.
 * @param text - The body of its file.
 * @param summary - Its summary.
 * @returns The HTML.
 */
const preview = (text: string, summary = "What it is for"): string =>
  html(
    createElement(EntryPreview, {
      entry: entry(PATH, "title: Plan A", "status: active", `summary: ${summary}`),
      text,
      titles: new Map([[PATH, "Plan A"]]),
      context: NO_REPO,
    }),
  );

describe("EntryPreview", () => {
  it("shows the summary, the details and the three newest log entries, with links to the rest", () => {
    const out = preview(
      "## Log\n\n- 2026-01-04: fourth.\n- 2026-01-03: third.\n- 2026-01-02: second.\n- 2026-01-01: first.\n",
    );

    expect(out).toContain("What it is for");
    expect(out).toContain("alpha");
    expect(hasLink(out, `/view/${PATH}`, "Open the document")).toBe(true);
    expect(out).toContain("Latest log entries");
    expect(out).toContain(`href="/log/${PATH}"`);
    expect(out).toContain("second.");
    expect(out).not.toContain("first.");
  });

  it("leaves the log out for a document without one", () => {
    expect(preview("## Summary\n\nWords.\n")).not.toContain("Latest log");
  });

  it("shows text from a file as text, never as markup", () => {
    const out = preview("## Log\n\n- 2026-01-01: <script>alert(1)</script>x\n", "<b>bold</b>");

    expect(out).not.toMatch(/<(script|b)\b/i);
    expect(out).toContain("&lt;b&gt;bold&lt;/b&gt;");
  });
});
