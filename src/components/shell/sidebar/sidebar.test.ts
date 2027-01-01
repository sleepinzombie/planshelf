/**
 * @file Tests for the sidebar and the parts it holds: the page links, the search field, the
 * account menu, the collapse button and the tooltips. The sidebar is rendered whole, as the page
 * renders it.
 */

import { createElement, Fragment } from "react";
import { describe, expect, it, vi } from "vitest";

import { html } from "@/test/render";

import { loadRepository } from "@/lib/catalog/load";
import { summarise } from "@/lib/catalog/summary";
import { twoProjectEntries } from "@/test/entries";

import { ProblemCount, ProjectLinks, Sidebar } from "./sidebar";
import { SidebarToggle } from "./sidebar-toggle";
import { Tooltip } from "@/components/ui/tooltip/tooltip";

vi.mock("next/navigation", async (importOriginal) =>
  (await import("@/test/next-navigation")).navigationMock(
    await importOriginal<typeof import("next/navigation")>(),
  ),
);

vi.mock("@/lib/catalog/load", () => ({ loadRepository: vi.fn() }));

describe("ProblemCount", () => {
  /**
   * Renders the count for a repository with some entries that agrees with its index.
   * @param entries - The entries.
   * @returns The HTML.
   */
  const countOf = async (entries: typeof twoProjectEntries): Promise<string> => {
    const catalog = { sha: "0".repeat(40), entries, drift: [], hasIndex: true };
    vi.mocked(loadRepository).mockResolvedValueOnce({
      status: "ok",
      catalog,
      snapshot: { sha: catalog.sha, entries: [] },
    } as unknown as Awaited<ReturnType<typeof loadRepository>>);
    return html(createElement(Fragment, null, await ProblemCount()));
  };

  it("counts what needs attention, and says to a screen reader what the number is", async () => {
    expect(await countOf(twoProjectEntries)).toMatch(
      /^<span class="[^"]*"><span class="sr-only">, needing attention: <\/span>1<\/span>$/,
    );
  });

  it("shows nothing when everything is in order, or when the repository cannot be read", async () => {
    expect(await countOf(twoProjectEntries.slice(0, 1))).toBe("");
    vi.mocked(loadRepository).mockResolvedValueOnce({ status: "error", kind: "unavailable" });
    expect(await ProblemCount()).toBeNull();
  });
});

describe("ProjectLinks", () => {
  const out = html(createElement(ProjectLinks, { projects: summarise(twoProjectEntries) }));

  it("links each project to its list, with how many entries it has", () => {
    expect(out).toMatch(/<a [^>]*href="\/entries\?project=alpha"/);
    expect(out).toMatch(/<a [^>]*href="\/entries\?project=beta"/);
    expect(out).toContain(">3</span>");
    expect(out).toContain(">2</span>");
  });

  it("keeps each project's initial for the rail, hidden from a screen reader", () => {
    expect(out).toMatch(/<span aria-hidden="true" class="[^"]*uppercase[^"]*">a</);
    expect(out).toMatch(/<span aria-hidden="true" class="[^"]*uppercase[^"]*">b</);
  });

  it("gives neighbouring projects different colours", () => {
    expect(out.indexOf("bg-project-1")).toBeGreaterThan(-1);
    expect(out.indexOf("bg-project-2")).toBeGreaterThan(out.indexOf(">alpha</span>"));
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

    for (const label of ["Dashboard", "List", "New", "Conventions", "Drift"]) {
      expect(out).toMatch(
        new RegExp(
          `<a [^>]*><svg [^>]*aria-hidden="true"[^>]*>.*?</svg><span [^>]*>${label}</span>(<span [^>]*></span>)?</a>`,
        ),
      );
    }
    expect(out).not.toMatch(/<svg(?![^>]*aria-hidden="true")/);
  });

  it("links to the page that makes a new plan or doc", () => {
    const out = html(createElement(Sidebar, { login: "example-user" }));

    expect(out).toMatch(/<a [^>]*href="\/new"/);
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
    expect(group.match(/<form /g)).toHaveLength(3);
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
    const out = html(createElement(Sidebar, { login: "<script>x</script>" }));

    expect(out).not.toContain("<script>x</script>");
    expect(out).toContain("&lt;script&gt;x&lt;/script&gt;");
  });
});
