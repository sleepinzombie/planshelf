/**
 * @file Tests for the dashboard, the list and the small components around them, rendered with
 * made-up entries. They check what a person sees and where every link goes, and that text from a
 * file, such as a title, is shown as text and never as markup.
 */

import { createElement, Fragment, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The page the tests pretend to be on, for the components that read the address.
const current = vi.hoisted(() => ({ path: null as string | null }));

// The palette asks the router for navigation, which only exists inside a running app.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  /**
   * The address of the page the test is on.
   * @returns The path, or null when none is set, as outside a running app.
   */
  usePathname: () => current.path,
  /**
   * A router that goes nowhere.
   * @returns The router.
   */
  useRouter: () => ({
    /**
     * Does nothing.
     * @returns Nothing.
     */
    push: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    back: () => undefined,
    /**
     * Does nothing.
     * @returns Nothing.
     */
    forward: () => undefined,
  }),
}));

import type { GitHubErrorKind } from "@/lib/github/client";
import { NO_REPO } from "@/lib/markdown/context";
import type { Catalog } from "@/lib/plans/catalog";
import { readEntry, type Entry } from "@/lib/plans/entries";
import { parseFilters } from "@/lib/plans/filters";

import { AppFrame } from "./app-frame";
import { CommandPalette } from "./command-palette";
import { Dashboard } from "./dashboard";
import { DocumentView } from "./document-view";
import { EntryList } from "./entry-list";
import { DiffView } from "./diff-view";
import { DriftReport } from "./drift-report";
import { HistoryButtons } from "./history-buttons";
import { HistoryList } from "./history-list";
import { Sidebar } from "./sidebar";
import { SidebarToggle } from "./sidebar-toggle";
import { Tooltip } from "./tooltip";
import { Skeleton, SkeletonStatus } from "./skeleton";
import { VersionBanner } from "./version-banner";
import { RepositoryError } from "./repository-error";
import { StatusBadge } from "./status-badge";

/**
 * Renders an element to HTML text.
 * @param element - The element.
 * @returns The HTML.
 */
const html = (element: ReactElement): string => renderToStaticMarkup(element);

/**
 * Escapes text so it matches itself, and nothing else, inside a regular expression. Backslashes
 * are escaped too, so no character in the text can change what the expression means.
 * @param text - The text to match.
 * @returns The text with every character that has a meaning in a regular expression escaped.
 * @example
 * escapeRegExp("a.b?c\\d"); // "a\\.b\\?c\\\\d"
 */
const escapeRegExp = (text: string): string => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

/**
 * Checks that some HTML has a link to an address with some text, whatever order its attributes
 * are printed in.
 * @param out - The HTML.
 * @param href - The address, as it is written in the HTML.
 * @param text - The link's text.
 * @returns Whether the link is there.
 */
const hasLink = (out: string, href: string, text: string): boolean =>
  new RegExp(`<a [^>]*href="${escapeRegExp(href)}"[^>]*>${escapeRegExp(text)}</a>`).test(out);

/**
 * Builds an entry from a path and some front matter fields.
 * @param path - The entry's path.
 * @param fields - Front matter lines.
 * @returns The entry.
 */
const entry = (path: string, ...fields: string[]): Entry =>
  readEntry(path, `---\n${fields.join("\n")}\n---\n`)!;

const entries = [
  entry(
    "plans/alpha/2026-01-01-a.md",
    "title: Plan A: the first",
    "status: active",
    "created: 2026-01-01",
  ),
  entry("plans/alpha/2026-01-02-b.md", "title: Plan B", "status: done", "created: 2026-01-02"),
  entry(
    "docs/alpha/notes.md",
    "title: Notes",
    "status: current",
    "kind: reference",
    "updated: 2026-01-09",
  ),
  entry("plans/beta/2026-01-03-c.md", "title: Plan C", "status: draft", "created: 2026-01-03"),
  entry("plans/beta/2026-01-04-odd.md", "title: Odd one", "status: current", "created: 2026-01-04"),
];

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
 * Checks that a project's card has a status pill: a link to an address that has a dot, the status
 * and its count.
 * @param out - The HTML.
 * @param href - The address, as it is written in the HTML.
 * @param status - The status.
 * @param count - How many entries have it.
 * @returns Whether the pill is there.
 */
const hasPill = (out: string, href: string, status: string, count: number): boolean =>
  new RegExp(
    `<a [^>]*href="${escapeRegExp(href)}"[^>]*><span aria-hidden="true" class="[^"]*"></span>${status} <b class="[^"]*">${count}</b></a>`,
  ).test(out);

describe("Dashboard", () => {
  const out = html(createElement(Dashboard, { catalog }));

  it("says how much was read, and at which commit", () => {
    expect(out).toContain("5 entries in 2 projects");
    expect(out).toContain("<code>0123456</code>");
  });

  it("counts each project by status, with a link to exactly those entries", () => {
    expect(hasPill(out, "/entries?project=alpha&amp;status=active", "active", 1)).toBe(true);
    expect(hasPill(out, "/entries?project=alpha&amp;status=current", "current", 1)).toBe(true);
    expect(hasPill(out, "/entries?project=beta&amp;status=draft", "draft", 1)).toBe(true);
    // The total and the entries with a status that does not fit include finished and retired ones.
    expect(hasLink(out, "/entries?project=alpha&amp;status=all", "3 entries")).toBe(true);
    expect(hasLink(out, "/entries?project=beta&amp;status=all", "2 entries")).toBe(true);
    expect(hasPill(out, "/entries?project=beta&amp;status=all", "other", 1)).toBe(true);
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
      }),
    );
    const empty = html(
      createElement(Dashboard, { catalog: { ...catalog, entries: [], drift: [] } }),
    );

    expect(quiet).toContain("1 entry in 1 project");
    expect(quiet).toContain("Every entry has a known status, and INDEX.md agrees with the files.");
    expect(empty).toContain("No plans or docs were found in the repository.");
  });
});

describe("EntryList", () => {
  /**
   * Renders the list with filters given as a query string.
   * @param query - The query parameters.
   * @returns The HTML.
   */
  const list = (query: Record<string, string> = {}) =>
    html(createElement(EntryList, { entries, filters: parseFilters(query) }));

  it("shows the entries worth reading, and says how many finished ones are hidden", () => {
    const out = list();

    expect(out).toContain("Showing 4 of 5 entries (1 finished or retired hidden).");
    expect(out).toContain("Plan A: the first");
    expect(out).not.toContain("Plan B");
  });

  it("says nothing about hidden entries when none are, or when the filters already ask for them", () => {
    const nothingHidden = html(
      createElement(EntryList, { entries: entries.slice(0, 1), filters: parseFilters({}) }),
    );

    expect(nothingHidden).toContain("Showing 1 of 1 entry.");
    expect(list({ project: "beta" })).toContain("Showing 2 of 5 entries.");
    expect(list({ status: "done" })).not.toContain("finished or retired hidden");
  });

  it("shows every entry for the status all, without that note", () => {
    const out = list({ status: "all" });

    expect(out).toContain("Showing 5 of 5 entries.");
    expect(out).toContain("Plan B");
    expect(out).not.toContain("finished or retired hidden");
  });

  it("links each title to its page, with the path encoded", () => {
    const out = html(
      createElement(EntryList, {
        entries: [entry("docs/alpha/a b#c.md", "title: Odd name", "status: current")],
        filters: parseFilters({}),
      }),
    );

    expect(out).toMatch(/<a [^>]*href="\/view\/docs\/alpha\/a%20b%23c\.md"[^>]*>.*Odd name/);
  });

  it("shows each filter that is set as a chip that removes only that filter", () => {
    const out = list({ project: "alpha", type: "plan" });

    expect(out).toContain('aria-label="Filters that are set"');
    expect(out).toMatch(/<a [^>]*href="\/entries\?type=plan"[^>]*>Project: alpha/);
    expect(out).toMatch(/<a [^>]*href="\/entries\?project=alpha"[^>]*>Type: plan/);
    expect(list()).not.toContain("Filters that are set");
  });

  it("shows a type, kind, status and date for each entry, with the path under its title", () => {
    const out = list({ status: "all" });

    expect(out).toContain('text-muted">docs/alpha/notes.md</span>');
    expect(out).toContain("doc, reference");
    expect(out).toContain("9 January 2026");
    expect(out).toContain(">current</span>");
  });

  it("keeps the filters in the form, so applying one does not lose the others", () => {
    const out = list({ project: "alpha", type: "plan", status: "done", kind: "reference" });

    expect(out).toMatch(
      /<form [^>]*action="\/entries"[^>]*method="get"|<form [^>]*method="get"[^>]*action="\/entries"/,
    );
    expect(out).toMatch(/<option value="alpha" selected="">alpha<\/option>/);
    expect(out).toMatch(/<option value="plan" selected="">Plans<\/option>/);
    expect(out).toMatch(/<option value="done" selected="">done<\/option>/);
    expect(out).toMatch(/<option value="reference" selected="">reference<\/option>/);
    expect(out).toContain('href="/entries"');
  });

  it("offers a status a file uses by mistake, so the file can be found", () => {
    const out = html(
      createElement(EntryList, {
        entries: [...entries, entry("docs/alpha/x.md", "status: wip")],
        filters: parseFilters({ status: "wip" }),
      }),
    );

    expect(out).toMatch(/<option value="wip" selected="">wip<\/option>/);
    expect(out).toContain("Showing 1 of 6 entries.");
  });

  it("says when nothing matches", () => {
    expect(list({ project: "nowhere" })).toContain("Nothing matches these filters.");
  });

  it("shows text from a file as text, never as markup", () => {
    const hostile = entry(
      "plans/alpha/2026-01-05-x.md",
      "title: <img src=x onerror=alert(1)><script>alert(1)</script>",
      "status: <b>active</b>",
    );
    const out = html(
      createElement(EntryList, { entries: [hostile], filters: parseFilters({ status: "all" }) }),
    );

    expect(out).not.toMatch(/<(img|script|b)\b/i);
    expect(out).toContain(
      "&lt;img src=x onerror=alert(1)&gt;&lt;script&gt;alert(1)&lt;/script&gt;",
    );
    expect(out).toContain("&lt;b&gt;active&lt;/b&gt;");
  });
});

describe("StatusBadge", () => {
  it("shows a known status in its own colour, and anything else in red", () => {
    expect(html(createElement(StatusBadge, { status: "active", known: true }))).toContain(
      "bg-ok/15",
    );
    expect(html(createElement(StatusBadge, { status: "active", known: false }))).toContain(
      "bg-bad/15",
    );
    expect(html(createElement(StatusBadge, { status: "wip", known: true }))).toContain("bg-bad/15");
    expect(html(createElement(StatusBadge, { status: "", known: false }))).toContain("no status");
  });
});

describe("RepositoryError", () => {
  it.each<[GitHubErrorKind, string]>([
    ["unauthorized", "GitHub no longer accepts your sign-in"],
    ["forbidden", "GitHub does not allow this request"],
    ["not-found", "The repository could not be found"],
    ["rate-limited", "GitHub&#x27;s rate limit is used up"],
    ["unavailable", "GitHub could not be reached"],
    ["invalid", "GitHub&#x27;s answer could not be used"],
  ])("explains %s, and shows nothing but the explanation", (kind, title) => {
    const out = html(createElement(RepositoryError, { kind }));

    expect(out).toContain(title);
    expect(out).toContain('role="alert"');
    expect(out).not.toMatch(/example-|ghu_|plans\//);
  });

  it("offers to sign in again only when that can help", () => {
    expect(html(createElement(RepositoryError, { kind: "unauthorized" }))).toContain(
      'href="/auth/login"',
    );
    for (const kind of [
      "forbidden",
      "not-found",
      "rate-limited",
      "unavailable",
      "invalid",
    ] as const) {
      expect(html(createElement(RepositoryError, { kind }))).not.toContain("/auth/login");
    }
  });
});

describe("Sidebar", () => {
  it("links the pages, shows who is signed in and signs out with a POST form", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toContain('href="/entries"');
    expect(out).toContain('href="/conventions"');
    expect(out).toContain('href="/drift"');
    expect(out).toContain("example-user");
    expect(out).toMatch(
      /<form [^>]*action="\/auth\/logout"[^>]*method="post"|<form [^>]*method="post"[^>]*action="\/auth\/logout"/,
    );
  });

  it("has a search form that sends the query to the search page, sized for a finger on a phone", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toMatch(/<form [^>]*action="\/search"/);
    expect(out).toContain('name="q"');
    expect(out).toMatch(/<input[^>]*type="search"[^>]*class="[^"]*text-base[^"]*sm:text-sm/);
  });

  it("gives each page link an icon that a screen reader skips, with the label still in the link", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    for (const label of ["Dashboard", "List", "Conventions", "Drift"]) {
      expect(out).toMatch(
        new RegExp(
          `<a [^>]*><svg [^>]*aria-hidden="true"[^>]*>.*?</svg><span [^>]*>${label}</span></a>`,
        ),
      );
    }
    expect(out).not.toMatch(/<svg(?![^>]*aria-hidden="true")/);
  });

  it("keeps every label as text when the sidebar is a rail, hiding it from sight but not from a screen reader", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toMatch(
      /<span class="[^"]*lg:group-data-\[collapsed=true\]\/side:sr-only">Drift<\/span>/,
    );
    expect(out).toMatch(/<span class="[^"]*sr-only[^"]*">Planshelf\s*<\/span>/);
  });

  it("draws no tooltip until the pointer rests on something, and leaves the trigger as it is", () => {
    const button = createElement("button", { type: "button" }, "Go");
    const props = { label: "Go somewhere", children: button };
    const out = html(createElement(Tooltip, props));

    expect(out).toBe('<span class="contents"><button type="button">Go</button></span>');
    expect(out).not.toContain("Go somewhere");
  });

  it("shows no button that collapses the sidebar until a script runs, and the rail needs none of it", () => {
    const toggle = createElement(SidebarToggle);
    const out = html(createElement(Sidebar, { login: "example-user", toggle }));

    expect(out).not.toContain("Collapse the sidebar");
    expect(out).not.toContain("Expand the sidebar");
  });

  it("has a search field that works as a form without a script, and names the palette's shortcut", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toMatch(/<input[^>]*aria-keyshortcuts="Control\+K Meta\+K"/);
    expect(out).not.toContain("⌘K");
  });

  it("shows who is signed in on a button that opens the account menu", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toMatch(/<button [^>]*popovertarget="[^"]+"[^>]*>/i);
    expect(out).toContain(">example-user</span>");
    expect(out).toMatch(/<span aria-hidden="true" class="[^"]*">e<\/span>/);
    expect(out).toMatch(/<div [^>]*popover="auto"[^>]*aria-label="Account"/);
  });

  it("offers System, Light and Dark as form posts to the theme route, and marks the one in force", () => {
    const out = html(createElement(Sidebar, { login: "example-user", theme: "dark" }));
    const group = out.slice(out.indexOf('role="group"'), out.indexOf("<hr"));

    for (const choice of ["system", "light", "dark"]) {
      expect(group).toContain(`name="theme" value="${choice}"`);
    }
    expect(group.match(/<form [^>]*action="\/theme"/g)).toHaveLength(3);
    expect(group.match(/aria-current="true"/g)).toHaveLength(1);
    /**
     * Finds the form of one choice.
     * @param markup - The HTML to search.
     * @param choice - The choice the form posts.
     * @returns The form's HTML.
     */
    const formOf = (markup: string, choice: string): string =>
      markup.split("<form ").find((form) => form.includes(`name="theme" value="${choice}"`)) ?? "";

    expect(formOf(group, "dark")).toContain('aria-current="true"');
    expect(formOf(group, "light")).not.toContain("aria-current");
    // With no scheme forced, the system's is the one in force.
    const system = html(createElement(Sidebar, { login: "example-user" }));
    expect(formOf(system, "system")).toContain('aria-current="true"');
  });

  it("signs out with a post to the sign-out route, from inside the menu", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));
    const menu = out.slice(out.indexOf("popover="));

    expect(menu).toMatch(/<form [^>]*action="\/auth\/logout"/);
    expect(menu).toContain("Sign out");
  });

  it("shows a login as text, never as markup", () => {
    expect(html(createElement(Sidebar, { login: "<script>x</script>" }))).not.toContain("<script>");
  });
});

describe("CommandPalette", () => {
  const out = html(createElement(CommandPalette));

  it("is a closed modal dialog with a labelled search box and a list of the pages", () => {
    expect(out).toMatch(/<dialog [^>]*aria-label="Command palette"/);
    expect(out).not.toMatch(/<dialog [^>]*\bopen\b/);
    expect(out).toMatch(/<input[^>]*role="combobox"[^>]*aria-label="Search plans and docs"/);
    for (const [label, href] of [
      ["Dashboard", "/"],
      ["Conventions", "/conventions"],
      ["Drift", "/drift"],
    ]) {
      expect(out).toContain(`>${label}</span>`);
      expect(href).toBeTruthy();
    }
    expect(out).not.toContain("See all results");
  });
});

describe("HistoryButtons", () => {
  /**
   * Renders the buttons on a page.
   * @param path - The page's path.
   * @returns The HTML.
   */
  const on = (path: string): string => {
    current.path = path;
    try {
      return html(createElement(HistoryButtons));
    } finally {
      current.path = null;
    }
  };

  it("is a link to the page one step up that says where it goes, so it works without a script", () => {
    const doc = on("/view/plans/example-project/a.md");
    const history = on("/history/plans/example-project/a.md");

    /**
     * Checks that the page has a link to an address with a label, whatever order its attributes are in.
     * @param markup - The HTML.
     * @param href - Where the link goes.
     * @param label - What the link is called.
     * @returns Whether it is there.
     */
    const goesTo = (markup: string, href: string, label: string): boolean =>
      markup
        .split("<a ")
        .some((tag) => tag.includes(`href="${href}"`) && tag.includes(`aria-label="${label}"`));

    expect(goesTo(doc, "/entries?project=example-project", "Back to example-project")).toBe(true);
    expect(goesTo(history, "/view/plans/example-project/a.md", "Back to a.md")).toBe(true);
    expect(goesTo(on("/entries"), "/", "Back to Dashboard")).toBe(true);
  });

  it("has nothing to go back to on the dashboard before the browser says there is history", () => {
    const out = on("/");

    expect(out).not.toContain("<a ");
    expect(out).toMatch(/<button [^>]*aria-label="Back"[^>]*aria-disabled="true"/);
  });

  it("has a Forward button that is disabled until there is somewhere to go forward to, and is left out on a phone", () => {
    const out = on("/entries");

    expect(out).toMatch(/<button [^>]*aria-label="Forward"[^>]*aria-disabled="true"/);
    expect(out).toContain('class="hidden sm:contents"');
  });
});

describe("AppFrame sidebar width", () => {
  /**
   * Renders the frame.
   * @param collapsed - Whether it starts collapsed.
   * @returns The HTML.
   */
  const frame = (collapsed?: boolean): string => {
    const props = { sidebar: "SIDEBAR", children: "PAGE", collapsed };
    return html(createElement(AppFrame, props));
  };

  it("starts open unless the server says the sidebar was collapsed, so the first response is the right width", () => {
    expect(frame()).toContain('data-collapsed="false"');
    expect(frame(true)).toContain('data-collapsed="true"');
    expect(frame(true)).toContain("lg:data-[collapsed=true]:grid-cols-[4rem_minmax(0,1fr)]");
  });
});

describe("AppFrame", () => {
  it("puts the sidebar beside the page from the lg width and keeps it out of reach until opened on a phone", () => {
    const props = { sidebar: "SIDEBAR", children: "PAGE" };
    const out = html(createElement(AppFrame, props));

    expect(out).toMatch(/<aside [^>]*id="sidebar"[^>]*class="[^"]*lg:sticky[^"]*max-lg:invisible/);
    expect(out).toContain("SIDEBAR");
    expect(out).toContain("PAGE");
    expect(out).toMatch(/<button [^>]*aria-expanded="false"[^>]*aria-controls="sidebar"/);
    expect(out).toContain('<nav aria-label="Breadcrumb"');
  });
});

/**
 * Where a file is on GitHub in the made-up repository.
 * @param path - The file's path.
 * @returns The address.
 */
const repoGithubUrl = (path: string): string =>
  `https://github.com/example-owner/example-plans/blob/abc/${path}`;

describe("Skeleton", () => {
  it("hides its shapes from a screen reader, which hears the wrapper's message", () => {
    const shapes = createElement(
      Fragment,
      null,
      createElement(Skeleton, { className: "h-4 w-full" }),
      createElement(Skeleton, { className: "h-24", variant: "card" }),
    );
    const props = { label: "Reading the document...", children: shapes };
    const out = html(createElement(SkeletonStatus, props));

    expect(out).toContain('role="status"');
    expect(out).toContain('<span class="sr-only">Reading the document...</span>');
    expect(out.match(/aria-hidden="true"/g)).toHaveLength(2);
    expect(out).toContain("rounded-2xl border border-line bg-surface h-24");
  });
});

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
    expect(out).toContain("example/one, example/two");
    expect(hasLink(out, githubUrl, "View on GitHub")).toBe(true);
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

  it("folds the table of contents away on a phone, so it does not push the document off the screen", () => {
    const out = view();

    expect(out).toMatch(/<details [^>]*lg:hidden[^>]*><summary[^>]*>On this page<\/summary>/);
    expect(out).toMatch(/<nav [^>]*class="hidden [^"]*lg:block/);
  });

  it("shows no table of contents for a document with no headings to jump to", () => {
    expect(view({ text: "Just text." })).not.toContain("On this page");
  });

  it("has a marker for the back to top button, a title it can move focus to, and no button until a script runs", () => {
    const out = view();

    expect(out).toMatch(/<span aria-hidden="true" class="block h-px"><\/span>/);
    expect(out).toMatch(/<h1 id="page-title" tabindex="-1"/);
    expect(out).not.toContain("Back to top");
  });

  it("has tabs for the document's other pages, and marks Read as the current one", () => {
    const out = view({ historyHref: "/history/plans/alpha/2026-01-02-b.md" });

    expect(out).toContain('aria-label="This document"');
    expect(out).toMatch(/<span aria-current="page"[^>]*>Read<\/span>/);
    expect(hasLink(out, "/history/plans/alpha/2026-01-02-b.md", "History")).toBe(true);
  });

  it("does not claim an earlier version is the one being read", () => {
    const out = view({ banner: "BANNER", historyHref: "/history/x.md" });

    expect(out).not.toContain('aria-current="page"');
    expect(out).toContain("BANNER");
    expect(hasLink(out, "/history/x.md", "History")).toBe(true);
  });

  it("shows the Conventions page without a header of fields", () => {
    const out = view({ title: "Conventions", entry: null, text: "# Readme\n\n## Layout\n" });

    expect(out).toContain("Conventions");
    expect(out).not.toContain("Started");
    expect(out).not.toContain(">active<");
    expect(out).toContain("View on GitHub");
  });

  it("shows a status the entry's type cannot have in red", () => {
    const odd = entry("plans/alpha/x.md", "title: Odd", "status: current");

    expect(view({ entry: odd })).toContain("bg-bad/15");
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

describe("DriftReport", () => {
  const groups = [
    {
      kind: "missing-row" as const,
      title: "Files with no row in the index",
      fix: "Add a row.",
      items: [
        { path: "plans/p/a.md", message: "plans/p/a.md has no row in INDEX.md", exists: true },
      ],
    },
    {
      kind: "missing-file" as const,
      title: "Rows for files that do not exist",
      fix: "Remove the row.",
      items: [
        { path: "plans/p/gone.md", message: "INDEX.md links plans/p/gone.md", exists: false },
      ],
    },
  ];

  it("lists each problem under its group, linking only files that exist", () => {
    const out = html(createElement(DriftReport, { noIndex: false, groups }));

    expect(out).toContain("Files with no row in the index (1)");
    expect(out).toContain('href="/view/plans/p/a.md"');
    expect(out).not.toContain('href="/view/plans/p/gone.md"');
  });

  it("says when everything is in order, and when there is no index", () => {
    expect(html(createElement(DriftReport, { noIndex: false, groups: [] }))).toContain(
      "agrees with the files",
    );
    expect(html(createElement(DriftReport, { noIndex: true, groups: [] }))).toContain(
      "no INDEX.md",
    );
  });

  it("shows a message as text, never as markup", () => {
    const hostile = [
      { ...groups[0]!, items: [{ path: "x", message: "<script>x</script>", exists: false }] },
    ];

    expect(html(createElement(DriftReport, { noIndex: false, groups: hostile }))).not.toContain(
      "<script>",
    );
  });
});

describe("the history pages", () => {
  const NEW = "c".repeat(40);
  const OLD = "a".repeat(40);
  const commits = [
    { sha: NEW, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "Second" },
    { sha: OLD, date: "2026-01-01T03:04:05Z", author: "Example Author", message: "<b>First</b>" },
  ];

  it("lists each commit with links to read it and to compare it with the one before", () => {
    const out = html(
      createElement(HistoryList, {
        title: "A plan",
        path: "plans/p/a.md",
        commits,
        currentHref: "/view/plans/p/a.md",
      }),
    );

    expect(out).toContain("2 versions");
    expect(out).toContain(`href="/version/plans/p/a.md?at=${NEW}"`);
    expect(out).toContain(`href="/version/plans/p/a.md?at=${OLD}"`);
    expect(out).toContain(`href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}"`);
    expect(out).toMatch(/<form [^>]*action="\/compare\/plans\/p\/a\.md"/);
    expect(out).toContain("2 January 2026, 03:04 UTC");
    expect(out).not.toContain("<b>First</b>");
  });

  it("offers no comparison for a file with one version, and says so for one with none", () => {
    const one = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits: commits.slice(0, 1),
        currentHref: "/x",
      }),
    );
    const none = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits: [],
        currentHref: "/x",
      }),
    );

    expect(one).not.toContain("<form");
    expect(one).not.toContain("/compare/");
    expect(none).toContain("No commits were found");
  });

  it("says a version is earlier and leads back, and says when it is the current one", () => {
    const earlier = html(
      createElement(VersionBanner, {
        path: "plans/p/a.md",
        commit: commits[1]!,
        current: commits[0]!,
        currentHref: "/view/plans/p/a.md",
      }),
    );
    const current = html(
      createElement(VersionBanner, {
        path: "plans/p/a.md",
        commit: commits[0]!,
        current: commits[0]!,
        currentHref: "/view/plans/p/a.md",
      }),
    );

    expect(earlier).toContain("This is an earlier version.");
    expect(earlier).toContain('href="/view/plans/p/a.md"');
    expect(earlier).toContain(`href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}"`);
    expect(current).toContain("This is the current version.");
    expect(current).not.toContain("/compare/");
  });

  it("shows a comparison with the changed lines marked, and every line as text", () => {
    const out = html(
      createElement(DiffView, {
        title: "A plan",
        path: "plans/p/a.md",
        from: commits[1]!,
        to: commits[0]!,
        rows: [
          { type: "same", text: "kept", oldNo: 1, newNo: 1 },
          { type: "remove", text: "<script>old()</script>", oldNo: 2, newNo: null },
          { type: "add", text: "new", oldNo: null, newNo: 2 },
          { type: "gap", skipped: 4 },
        ],
        added: 1,
        removed: 1,
      }),
    );

    expect(out).toContain("1 line added, 1 line removed.");
    expect(out).toContain("4 unchanged lines");
    expect(out).toContain("removed: ");
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;old()");
  });

  it("lets the reader switch between the unified and the side by side layout, with each choice a link", () => {
    const rows = [
      { type: "same" as const, text: "kept", oldNo: 1, newNo: 1 },
      { type: "remove" as const, text: "old", oldNo: 2, newNo: null },
      { type: "add" as const, text: "new", oldNo: null, newNo: 2 },
    ];
    const base = {
      title: "T",
      path: "plans/p/a.md",
      from: commits[1]!,
      to: commits[0]!,
      rows,
      added: 1,
      removed: 1,
    };
    const unified = html(createElement(DiffView, base));
    const split = html(createElement(DiffView, { ...base, layout: "split" }));

    expect(unified).toMatch(/<a [^>]*aria-current="true"[^>]*>unified<\/a>/);
    expect(unified).toContain(
      `href="/compare/plans/p/a.md?from=${OLD}&amp;to=${NEW}&amp;layout=split"`,
    );
    expect(split).toMatch(/<a [^>]*aria-current="true"[^>]*>split<\/a>/);
    // Side by side, the removed and the added line share one row.
    expect(split.match(/<tr[ >]/g)).toHaveLength(2);
    expect(unified.match(/<tr[ >]/g)).toHaveLength(3);
  });

  it("shows the versions of a file as a timeline, with the newest marked current", () => {
    const out = html(
      createElement(HistoryList, {
        title: "T",
        path: "plans/p/a.md",
        commits,
        currentHref: "/x",
      }),
    );

    expect(out.match(/>current<\/span>/g)).toHaveLength(1);
    expect(out).toContain("View this version");
  });

  it("says when versions are identical or too large to compare", () => {
    const base = { title: "T", path: "plans/p/a.md", from: commits[1]!, to: commits[0]! };

    expect(html(createElement(DiffView, { ...base, rows: [], added: 0, removed: 0 }))).toContain(
      "identical",
    );
    expect(html(createElement(DiffView, { ...base, rows: null, added: 0, removed: 0 }))).toContain(
      "too large to compare",
    );
  });
});
