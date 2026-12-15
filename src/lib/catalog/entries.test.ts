/**
 * @file Tests for turning the files of a repository into entries, run against made-up files,
 * including ones with no front matter at all.
 */

import { describe, expect, it } from "vitest";

import { entryDate, entryLabel, listEntries, locateEntry, readEntry } from "./entries";

describe("entryLabel and entryDate", () => {
  const dates = { created: "2026-01-01", updated: "2026-02-03" };

  it("name the type, and pick the date a plan or a doc is listed by", () => {
    expect(entryLabel({ type: "plan" })).toBe("Plan");
    expect(entryLabel({ type: "doc" })).toBe("Doc");
    expect(entryDate({ type: "plan", ...dates })).toBe("2026-01-01");
    expect(entryDate({ type: "doc", ...dates })).toBe("2026-02-03");
  });
});

describe("locateEntry", () => {
  it.each([
    ["plans/example-project/2026-01-02-example.md", "plan", "example-project"],
    ["docs/example-project/notes.md", "doc", "example-project"],
    ["docs/example-project/notes.v2.md", "doc", "example-project"],
  ])("reads %s as a %s of %s", (path, type, project) => {
    expect(locateEntry(path)).toMatchObject({ type, project });
  });

  it.each([
    "INDEX.md",
    "README.md",
    "plans/loose.md",
    "plans/example-project/nested/deeper.md",
    "plans/example-project/notes.txt",
    "plans/example-project/NOTES.MD",
    "templates/plan.md",
    "other/example-project/notes.md",
  ])("leaves %s out", (path) => {
    expect(locateEntry(path)).toBeNull();
  });
});

describe("readEntry and listEntries", () => {
  const plan = [
    "---",
    "title: Example plan: with a colon",
    "project: example-project",
    "repos: [example/one, example/two]",
    "status: active",
    "created: 2026-01-02",
    "updated: 2026-01-05",
    "supersedes:",
    "source:",
    "---",
    "# Body",
  ].join("\n");

  it("reads a plan's fields from its front matter and its place", () => {
    expect(readEntry("plans/example-project/2026-01-02-example.md", plan)).toEqual({
      type: "plan",
      project: "example-project",
      path: "plans/example-project/2026-01-02-example.md",
      title: "Example plan: with a colon",
      status: "active",
      kind: "",
      created: "2026-01-02",
      updated: "2026-01-05",
      repos: ["example/one", "example/two"],
      supersedes: "",
      related: [],
      summary: "",
    });
  });

  it("reads a doc's kind and related paths, and takes the folder, not the front matter, for the project", () => {
    const doc =
      "---\ntitle: Notes\nproject: somewhere-else\nkind: reference\nstatus: current\nrelated: [plans/example-project/a.md]\n---\n";
    const entry = readEntry("docs/example-project/notes.md", doc);

    expect(entry).toMatchObject({
      type: "doc",
      project: "example-project",
      kind: "reference",
      related: ["plans/example-project/a.md"],
    });
  });

  it("falls back to the file name for a title, and to empty text for anything missing", () => {
    expect(readEntry("docs/example-project/untitled-notes.md", "# No front matter\n")).toEqual({
      type: "doc",
      project: "example-project",
      path: "docs/example-project/untitled-notes.md",
      title: "untitled-notes",
      status: "",
      kind: "",
      created: "",
      updated: "",
      repos: [],
      supersedes: "",
      related: [],
      summary: "",
    });
    expect(readEntry("docs/example-project/a.b.md", "")?.title).toBe("a.b");
    expect(readEntry("docs/example-project/x.md", "---\ntitle: ''\n---\n")?.title).toBe("x");
  });

  it("reads the summary from the front matter, or else from the Summary section", () => {
    const path = "plans/example-project/2026-01-02-example.md";

    expect(
      readEntry(path, "---\nsummary: From the field.\n---\n## Summary\n\nIgnored.\n")?.summary,
    ).toBe("From the field.");
    expect(
      readEntry(path, "---\ntitle: T\n---\n## Summary\n\nFrom the *section*.\n")?.summary,
    ).toBe("From the section.");
  });

  it("lists plans before docs, then by project and file name, and leaves other files out", () => {
    const files = [
      { path: "docs/beta/z.md", text: "" },
      { path: "plans/beta/2026-01-01-a.md", text: "" },
      { path: "INDEX.md", text: "---\ntitle: Index\n---\n" },
      { path: "plans/alpha-two/b.md", text: "" },
      { path: "plans/alpha/b.md", text: "" },
      { path: "docs/alpha/a.md", text: "" },
      { path: "plans/alpha/a.md", text: "" },
    ];

    expect(listEntries(files).map((entry) => entry.path)).toEqual([
      "plans/alpha/a.md",
      "plans/alpha/b.md",
      "plans/alpha-two/b.md",
      "plans/beta/2026-01-01-a.md",
      "docs/alpha/a.md",
      "docs/beta/z.md",
    ]);
  });
});
