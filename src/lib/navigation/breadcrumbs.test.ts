/**
 * @file Tests for the breadcrumb trail and for which project a page belongs to.
 */

import { describe, expect, it } from "vitest";

import { breadcrumbs, parentOf, projectOf } from "./breadcrumbs";

describe("breadcrumbs", () => {
  it("names the pages that sit directly under the app", () => {
    expect(breadcrumbs("/")).toEqual([{ label: "Dashboard" }]);
    expect(breadcrumbs("/entries")).toEqual([{ label: "List" }]);
    expect(breadcrumbs("/drift")).toEqual([{ label: "Drift" }]);
    expect(breadcrumbs("/settings")).toEqual([{ label: "Settings" }]);
    expect(breadcrumbs("/changelog")).toEqual([{ label: "Changelog" }]);
    expect(breadcrumbs("/new")).toEqual([{ label: "New plan or doc" }]);
    expect(breadcrumbs("/conventions")).toEqual([{ label: "Conventions" }]);
  });

  it("shows a document as its project and file name, with the project linking to its list", () => {
    expect(breadcrumbs("/view/plans/example-project/2026-01-01-a%20b.md")).toEqual([
      { label: "example-project", href: "/entries?project=example-project" },
      { label: "2026-01-01-a b.md" },
    ]);
  });

  it("keeps the file linked when the page is about its history, an earlier version or a comparison", () => {
    for (const [route, label] of [
      ["history", "History"],
      ["version", "Earlier version"],
      ["compare", "Compare"],
      ["changes", "Changes"],
      ["log", "Log"],
      ["edit", "Edit"],
    ]) {
      expect(breadcrumbs(`/${route}/docs/example-project/notes.md`)).toEqual([
        { label: "example-project", href: "/entries?project=example-project" },
        { label: "notes.md", href: "/view/docs/example-project/notes.md" },
        { label },
      ]);
    }
  });

  it("puts the README under Conventions", () => {
    expect(breadcrumbs("/history/README.md")).toEqual([
      { label: "Conventions", href: "/conventions" },
      { label: "History" },
    ]);
  });

  it("falls back to the dashboard for an address it has no page for, and shows text as text", () => {
    expect(breadcrumbs("/nothing/here")).toEqual([{ label: "Dashboard", href: "/" }]);
    expect(breadcrumbs("/view/plans")).toEqual([{ label: "Dashboard", href: "/" }]);
    expect(breadcrumbs("/view/plans/%E0%A4%A/x.md")[0]?.label).toBe("%E0%A4%A");
  });
});

describe("projectOf", () => {
  it("reads the project from the list's query and from a file's address", () => {
    expect(projectOf("/entries", new URLSearchParams("project=example"))).toBe("example");
    expect(projectOf("/entries", new URLSearchParams())).toBeNull();
    expect(projectOf("/view/plans/example/a.md", new URLSearchParams())).toBe("example");
    expect(projectOf("/drift", new URLSearchParams("project=example"))).toBeNull();
  });
});

describe("parentOf", () => {
  it("is the dashboard for a page under it, and nothing for the dashboard itself", () => {
    expect(parentOf("/")).toBeNull();
    for (const path of ["/entries", "/drift", "/conventions", "/search"]) {
      expect(parentOf(path)).toEqual({ label: "Dashboard", href: "/" });
    }
  });

  it("is the project's list for a document, and the document for its history, versions and comparisons", () => {
    expect(parentOf("/view/plans/example-project/a.md")).toEqual({
      label: "example-project",
      href: "/entries?project=example-project",
    });
    for (const route of ["history", "version", "compare", "changes", "log", "edit"]) {
      expect(parentOf(`/${route}/plans/example-project/a.md`)).toEqual({
        label: "a.md",
        href: "/view/plans/example-project/a.md",
      });
    }
  });

  it("is Conventions for the README's pages, and the dashboard for an address it has no page for", () => {
    expect(parentOf("/history/README.md")).toEqual({ label: "Conventions", href: "/conventions" });
    expect(parentOf("/nothing/here")).toEqual({ label: "Dashboard", href: "/" });
  });
});
