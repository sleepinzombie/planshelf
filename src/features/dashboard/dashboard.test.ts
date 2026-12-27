/**
 * @file Tests for the dashboard, rendered with made-up entries: what it counts, and where every
 * number and every status links to.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import type { Catalog } from "@/lib/catalog/catalog";
import { NO_REPO } from "@/lib/markdown/context";
import { twoProjectEntries as entries } from "@/test/entries";
import { escapeRegExp, hasLink, html } from "@/test/render";

import { Dashboard } from "./dashboard";
import type { ActivityEntry } from "./load-activity";

const catalog: Catalog = {
  sha: "0123456789abcdef0123456789abcdef01234567",
  entries,
  drift: [
    {
      kind: "missing-row",
      path: "docs/alpha/notes.md",
      message: "docs/alpha/notes.md has no row in INDEX.md",
    },
  ],
  hasIndex: true,
};

/**
 * Checks that a project's row has a link for a status: an address, a dot, the status and its count.
 * @param out - The HTML.
 * @param href - The address, as it is written in the HTML.
 * @param status - The status.
 * @param count - How many entries have it.
 * @returns Whether the link is there.
 */
const hasStatus = (out: string, href: string, status: string, count: number): boolean =>
  new RegExp(
    `<a [^>]*href="${escapeRegExp(href)}"[^>]*><span aria-hidden="true" class="[^"]*"></span>${status} <b class="[^"]*">${count}</b></a>`,
  ).test(out);

describe("Dashboard", () => {
  const out = html(createElement(Dashboard, { catalog, activity: [] }));

  it("says how much was read, and at which commit", () => {
    expect(out).toContain("5 entries in 2 projects");
    expect(out).toContain("<code>0123456</code>");
  });

  it("counts each project by status, with a link to exactly those entries", () => {
    expect(hasStatus(out, "/entries?project=alpha&amp;status=active", "active", 1)).toBe(true);
    expect(hasStatus(out, "/entries?project=alpha&amp;status=current", "current", 1)).toBe(true);
    expect(hasStatus(out, "/entries?project=beta&amp;status=draft", "draft", 1)).toBe(true);
    // The total and the entries with a status that does not fit include finished and retired ones.
    expect(hasLink(out, "/entries?project=alpha&amp;status=all", "3 entries")).toBe(true);
    expect(hasLink(out, "/entries?project=beta&amp;status=all", "2 entries")).toBe(true);
    expect(hasStatus(out, "/entries?project=beta&amp;status=all", "other", 1)).toBe(true);
    expect(hasLink(out, "/entries?project=beta", "beta")).toBe(true);
  });

  it("shows headline numbers that link to the entries they count", () => {
    expect(out).toMatch(/href="\/entries\?type=plan&amp;status=active"[^>]*><span[^>]*>1<\/span>/);
    expect(out).toMatch(/href="\/entries\?type=plan&amp;status=draft"[^>]*><span[^>]*>1<\/span>/);
    expect(out).toMatch(/href="\/entries\?type=doc&amp;status=current"[^>]*><span[^>]*>1<\/span>/);
    expect(out).toMatch(/href="\/drift"[^>]*><span[^>]*text-warn[^>]*>2<\/span>/);
  });

  it("draws each project's spread over the statuses as a bar, and links a status only when it has entries", () => {
    expect(out.match(/<svg [^>]*viewBox="0 0 100 8"/g)).toHaveLength(2);
    expect(out).not.toContain("status=archived");
    expect(out).not.toContain("style=");
  });

  it("totals each status across the projects, with the unknown ones leading to the drift page", () => {
    const totals = out.slice(out.indexOf('id="statuses"'));

    expect(totals).toMatch(/href="\/entries\?status=active"[^>]*>.*?>1<\/span><\/a>/);
    expect(totals).toMatch(
      /href="\/drift"[^>]*>(?:(?!<\/a>).)*unknown<\/span><span[^>]*>1<\/span>/,
    );
    expect(totals).not.toContain("status=outdated");
  });

  it("lists what needs attention", () => {
    expect(out).toContain("docs/alpha/notes.md has no row in INDEX.md");
    expect(out).toContain(
      "plans/beta/2026-01-04-odd.md has the status &#x27;current&#x27;, which is not a status a plan can have",
    );
  });

  it("says so when everything is in order, and when there is nothing at all", () => {
    const quiet = html(
      createElement(Dashboard, {
        catalog: { ...catalog, entries: entries.slice(0, 1), drift: [] },
        activity: [],
      }),
    );
    const empty = html(
      createElement(Dashboard, { catalog: { ...catalog, entries: [], drift: [] }, activity: [] }),
    );

    expect(quiet).toContain("1 entry in 1 project");
    expect(quiet).toContain("Every entry has a known status, and INDEX.md agrees with the files.");
    expect(empty).toContain("No plans or docs were found in the repository.");
  });
});

describe("Dashboard activity", () => {
  const first = entries[0]!;
  const activity: ActivityEntry[] = [
    {
      date: "2026-01-05",
      body: "`v1.0.0` released and the pull request merged",
      tags: { tags: ["release", "merged"], version: "v1.0.0" },
      entry: first,
      context: NO_REPO,
    },
    {
      date: "2026-01-03",
      body: "<script>alert(1)</script> plain note",
      tags: { tags: [], version: null },
      entry: first,
      context: NO_REPO,
    },
  ];

  it("lists the newest entries with their date, tags, text and the document they came from", () => {
    const out = html(createElement(Dashboard, { catalog, activity }));

    expect(out).toContain(">Recent activity<");
    expect(out).toContain('<time dateTime="2026-01-05"');
    expect(out).toContain("5 January 2026");
    expect(out).toContain(">Release v1.0.0<");
    expect(out).toContain("<code>v1.0.0</code>");
    expect(hasLink(out, `/view/${first.path}`, first.title)).toBe(true);
    expect(out.indexOf("5 January 2026")).toBeLessThan(out.indexOf("3 January 2026"));
  });

  it("renders entry text through the Markdown pipeline, so a script in it does nothing", () => {
    expect(html(createElement(Dashboard, { catalog, activity }))).not.toContain("<script");
  });

  it("shows no feed when there is no activity", () => {
    expect(html(createElement(Dashboard, { catalog, activity: [] }))).not.toContain(
      "Recent activity",
    );
  });
});
