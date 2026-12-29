/**
 * @file Tests for one document as a page shows it: the header with what the front matter says,
 * the table of contents and the rendered body. Everything that comes from the file must be shown
 * as text, never as markup.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { NO_REPO } from "@/lib/markdown/context";
import { entry } from "@/test/entries";
import { githubUrl as repoGithubUrl } from "@/test/markdown";
import { escapeRegExp, hasLink, html } from "@/test/render";

import { DocumentView } from "./document-view";

describe("DocumentView", () => {
  const doc = entry(
    "plans/alpha/2026-01-02-b.md",
    "title: Plan B: the second",
    "status: active",
    "created: 2026-01-02",
    "updated: 2026-01-05",
    "repos: [example/one, example/two]",
    "supersedes: plans/alpha/2026-01-01-a.md",
    "related: [docs/alpha/notes.md, plans/alpha/moved-away.md]",
  );
  const titles = new Map([
    ["plans/alpha/2026-01-01-a.md", "Plan A: the first"],
    ["docs/alpha/notes.md", "Notes"],
    ["plans/alpha/2026-01-02-b.md", "Plan B: the second"],
  ]);
  const text =
    "---\ntitle: x\n---\n# Plan B\n\nIntro.\n\n## Context\n\n### Detail\n\n#### Deeper\n\n##### Deepest\n";
  const githubUrl = "https://github.com/example-owner/example-plans/blob/abc/plans/alpha/b.md";

  /**
   * Renders a document with the pieces above, changing some of them.
   * @param overrides - What to change.
   * @returns The HTML.
   */
  const view = (overrides: Partial<Parameters<typeof DocumentView>[0]> = {}) =>
    html(
      createElement(DocumentView, {
        title: doc.title,
        entry: doc,
        path: doc.path,
        text,
        titles,
        githubUrl,
        context: NO_REPO,
        ...overrides,
      }),
    );

  it("shows the title, the status, the dates, the repos and where the file is on GitHub", () => {
    const out = view();

    expect(out).toContain("<h1");
    expect(out).toContain("Plan B: the second");
    expect(out).toContain(">active</span>");
    expect(out).toContain("plans/alpha/2026-01-02-b.md</code>");
    expect(out).toContain("2 January 2026");
    expect(out).toContain("5 January 2026");
    expect(out).toContain("<span>example/one</span><span>example/two</span>");
    expect(out).toMatch(
      new RegExp(`<a [^>]*href="${escapeRegExp(githubUrl)}"[^>]*aria-label="View on GitHub"`),
    );
    expect(out).toContain('rel="noopener noreferrer nofollow"');
  });

  it("links what it replaces and what it relates to when the repository has them, and shows text when not", () => {
    const out = view();

    expect(hasLink(out, "/view/plans/alpha/2026-01-01-a.md", "Plan A: the first")).toBe(true);
    expect(hasLink(out, "/view/docs/alpha/notes.md", "Notes")).toBe(true);
    expect(out).toContain("<span>plans/alpha/moved-away.md</span>");
    expect(out).not.toContain("/view/plans/alpha/moved-away.md");
  });

  it("builds a table of contents from the headings, without the title and the deepest levels", () => {
    const out = view();

    expect(out).toContain('aria-label="On this page"');
    expect(hasLink(out, "#user-content-context", "Context")).toBe(true);
    expect(hasLink(out, "#user-content-detail", "Detail")).toBe(true);
    expect(hasLink(out, "#user-content-deeper", "Deeper")).toBe(true);
    expect(out).not.toContain("Deepest</a>");
    expect(out).not.toMatch(/<a [^>]*href="#user-content-plan-b"/);
  });

  it("has the details and the contents once, folded between the title and the text", () => {
    const out = view();
    const folded = out.indexOf("<details");

    expect(out).toMatch(/<details [^>]*><summary[^>]*>Details and contents<\/summary>/);
    expect(out).not.toMatch(/<details [^>]*\bopen\b/);
    expect(out.match(/aria-label="On this page"/g)).toHaveLength(1);
    expect(folded).toBeGreaterThan(out.indexOf("<h1"));
    expect(folded).toBeLessThan(out.indexOf("data-document-body"));
  });

  it("says the title once when the document opens with it as a heading", () => {
    const out = view({ text: "# Plan B: the second\n\nIntro.\n" });

    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(view({ text: "# Another name\n\nIntro.\n" }).match(/<h1/g)).toHaveLength(2);
  });

  it("shows no table of contents for a document with no headings to jump to", () => {
    expect(view({ text: "Just text." })).not.toContain("On this page");
  });

  it("has a marker for the back to top button, a title it can move focus to, and no button until a script runs", () => {
    const out = view();

    expect(out).toMatch(/<span aria-hidden="true" class="-mb-px block h-px"><\/span>/);
    expect(out).toMatch(/<h1 id="page-title" tabindex="-1"/);
    expect(out).not.toContain("Back to top");
  });

  it("has tabs for the document's other pages, and marks Read as the current one", () => {
    const out = view();

    expect(out).toContain('aria-label="This document"');
    expect(out).toMatch(/<span aria-current="page"[^>]*>Read<\/span>/);
    expect(hasLink(out, "/history/plans/alpha/2026-01-02-b.md", "History")).toBe(true);
    expect(hasLink(out, "/changes/plans/alpha/2026-01-02-b.md", "Changes")).toBe(true);
  });

  it("has an Edit tab for the current version of an entry, and none for an earlier version or the README", () => {
    expect(hasLink(view(), "/edit/plans/alpha/2026-01-02-b.md", "Edit")).toBe(true);
    expect(view({ banner: "An earlier version" })).not.toContain(">Edit<");
    expect(view({ entry: null })).not.toContain(">Edit<");
  });

  it("has a Log tab only for a current document that has a dated log", () => {
    const logged = `${text}\n## Log\n\n- 2026-01-02: created\n`;

    expect(hasLink(view({ text: logged }), "/log/plans/alpha/2026-01-02-b.md", "Log")).toBe(true);
    expect(view()).not.toContain('href="/log/');
    expect(view({ text: `${text}\n## Log\n\n- only a note\n` })).not.toContain('href="/log/');
    expect(view({ text: logged, banner: "BANNER" })).not.toContain('href="/log/');
    expect(view({ text: logged, entry: null })).not.toContain('href="/log/');
  });

  describe("the log", () => {
    const days = Array.from(
      { length: 7 },
      (_, index) => `- 2026-01-0${index + 1}: entry ${index + 1}`,
    );
    const logged = `${text}\n## Log\n\n${days.join("\n")}\n\n## After\n\nText after.\n`;

    it("shows the latest five entries and a link to the whole log in place of the list", () => {
      const out = view({ text: logged });

      for (const shown of ["entry 7", "entry 6", "entry 5", "entry 4", "entry 3"]) {
        expect(out).toContain(shown);
      }
      expect(out).not.toContain("entry 2");
      expect(out).not.toContain("entry 1<");
      expect(out).toContain("View the full log (7 entries)");
      expect(out).toMatch(/href="\/log\/plans\/alpha\/2026-01-02-b.md"[^>]*>View the full log/);
      expect(out).not.toContain("<ul><li>2026");
    });

    it("puts the newest entry beside the document too, with a link to the whole log", () => {
      const panel = view({ text: logged }).split("data-document-body")[0]!;

      expect(panel).toContain("Latest log entry");
      expect(panel).toContain("7 January 2026");
      expect(panel).toContain("entry 7");
      expect(panel).not.toContain("entry 6");
      expect(panel).toMatch(/href="\/log\/plans\/alpha\/2026-01-02-b.md"[^>]*>All 7/);
      expect(view()).not.toContain("Latest log entry");
    });

    it("keeps the Log heading in the document and in the contents, and the text after it", () => {
      const out = view({ text: logged });

      expect(out).toContain(">Log</h2>");
      expect(out).toContain('href="#user-content-log"');
      expect(out).toContain("Text after.");
    });

    it("shows the list as it is written on an earlier version and when the log has no date", () => {
      expect(view({ text: logged, banner: "BANNER" })).toContain("entry 1");
      expect(view({ text: `${text}\n## Log\n\n- only a note\n` })).toContain("only a note");
      expect(view({ text: `${text}\n## Log\n\n- only a note\n` })).not.toContain(
        "View the full log",
      );
    });
  });

  it("marks the element that holds the rendered document, so the browser can read it to summarise", () => {
    const out = view();

    expect(out).toMatch(/<div [^>]*data-document-body="true">\s*<div class="markdown-body">/);
    expect(out).not.toContain("Summarise this document");
  });

  it("does not claim an earlier version is the one being read", () => {
    const out = view({ banner: "BANNER" });

    expect(out).not.toContain('aria-current="page"');
    expect(out).toContain("BANNER");
    expect(hasLink(out, "/view/plans/alpha/2026-01-02-b.md", "Read")).toBe(true);
    expect(hasLink(out, "/history/plans/alpha/2026-01-02-b.md", "History")).toBe(true);
  });

  it("shows the Conventions page without a header of fields", () => {
    const out = view({
      title: "Conventions",
      entry: null,
      path: "README.md",
      text: "# Readme\n\n## Layout\n",
    });

    expect(out).toContain("Conventions");
    expect(out).not.toContain("Started");
    expect(out).not.toContain(">active<");
    expect(out).toContain("View on GitHub");
  });

  it("shows a status the entry's type cannot have in red", () => {
    const odd = entry("plans/alpha/x.md", "title: Odd", "status: current");

    expect(view({ entry: odd })).toMatch(
      /<span class="[^"]*text-bad[^"]*"><span aria-hidden="true" class="[^"]*bg-bad"/,
    );
  });

  it("shows text from the front matter as text, never as markup", () => {
    const hostile = entry(
      "plans/alpha/h.md",
      "title: <img src=x onerror=alert(1)>",
      "status: <b>active</b>",
      "repos: [<script>alert(1)</script>]",
      "supersedes: <SCRIPT>alert(2)</SCRIPT>",
      "related: [<b>x</b>]",
    );
    const out = view({ title: hostile.title, entry: hostile });

    expect(out).not.toMatch(/<(img|script|b)\b/i);
    expect(out).toContain("&lt;SCRIPT&gt;alert(2)&lt;/SCRIPT&gt;");
  });

  it("points the links, images and badges in the body at the repository around the document", () => {
    const context = {
      documentPath: "plans/alpha/2026-01-02-b.md",
      files: new Set(["plans/alpha/2026-01-01-a.md", "plans/alpha/pic.png", "templates/plan.md"]),
      entries: new Set(["plans/alpha/2026-01-01-a.md"]),
      repos: [],
      githubUrl: repoGithubUrl,
    };
    const out = view({
      context,
      text: "# T\n\n[a](2026-01-01-a.md) [t](../../templates/plan.md)\n\n![p](pic.png) ![b](https://img.shields.io/badge/state-open-brightgreen)\n",
    });

    expect(hasLink(out, "/view/plans/alpha/2026-01-01-a.md", "a")).toBe(true);
    expect(out).toContain(
      'href="https://github.com/example-owner/example-plans/blob/abc/templates/plan.md"',
    );
    expect(out).toContain('src="/api/files/plans/alpha/pic.png"');
    expect(out).toContain("markdown-badge-colour-brightgreen");
    expect(out).not.toContain("img.shields.io");
  });

  it("renders the body through the Markdown pipeline, so a script in it does nothing", () => {
    const out = view({
      text: "# T\n\n<script>alert(1)</script><img src=x onerror=alert(1)>\n\n## A\n",
    });

    expect(out).not.toMatch(/<script|onerror/i);
  });

  describe("the list of pull requests and issues it mentions", () => {
    const context = { ...NO_REPO, repos: ["example-owner/example-repo"] };
    const withLog =
      "# Plan B\n\nSee #1 and other-owner/other#9.\n\n## Log\n\n- 2026-02-03: opened #7\n- 2026-02-12: #7 is merged, see #1\n";

    it("lists what the body and the log mention, with counts, dates and a merged marker", () => {
      const out = view({ context, text: withLog });

      expect(out).toContain("Pull requests and issues (3)");
      expect(out).toContain("example-owner/example-repo#7");
      expect(out).toContain("other-owner/other#9");
      expect(out).toContain("2 mentions");
      expect(out).toContain("3 February 2026 to 12 February 2026");
      expect(out).toContain(">Merged</span>");
    });

    it("keeps a reference that only the log names, although the log is replaced by a card", () => {
      const out = view({ context, text: "# Plan B\n\n## Log\n\n- 2026-02-03: opened #7\n" });

      expect(out).toContain("Pull requests and issues (1)");
      expect(out).toContain("example-owner/example-repo#7");
    });

    it("is not drawn for a document with no reference", () => {
      expect(view({ context })).not.toContain("Pull requests and issues");
    });
  });
});

describe("code blocks in a document", () => {
  const code = html(
    createElement(DocumentView, {
      title: "T",
      entry: null,
      path: "README.md",
      text: "# T\n\n```ts\nconst a = 1;\n```\n\n```\nplain\n```\n",
      titles: new Map(),
      githubUrl: "https://github.com/example-owner/example-plans/blob/abc/README.md",
      context: NO_REPO,
    }),
  );

  it("puts each fenced block under a header that names its language", () => {
    expect(code).toMatch(/<div class="markdown-code-header"><small>ts<\/small>/);
    expect(code).toMatch(/<div class="markdown-code-header"><small><\/small>/);
    expect(code.match(/class="markdown-code"/g)).toHaveLength(2);
  });

  it("leaves the code exactly as it was written, and shows no copy button until a script runs", () => {
    expect(code).toContain("const");
    expect(code).toContain("plain");
    expect(code).not.toContain("<button");
  });
});
