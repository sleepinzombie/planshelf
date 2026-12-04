/**
 * @file Tests for the front matter parser and the entry listing, run against made-up files that copy the quirks of
 * real ones: an unquoted colon in a title, a `#` in a title, flow lists, empty fields and files
 * with no front matter at all.
 */

import { describe, expect, it } from "vitest";

import { listEntries, locateEntry, readEntry } from "./entries";
import { parseFlowList, parseFrontMatter } from "./front-matter";

describe("parseFrontMatter", () => {
  it("reads flat fields and keeps an unquoted colon inside a value", () => {
    const text = [
      "---",
      "title: Example plan: phase one, then phase two",
      "project: example-project",
      "status: draft",
      "created: 2026-01-02",
      "---",
      "# Body",
    ].join("\n");

    expect(parseFrontMatter(text)).toEqual({
      title: "Example plan: phase one, then phase two",
      project: "example-project",
      status: "draft",
      created: "2026-01-02",
    });
  });

  it("keeps a # that is part of a value and drops a comment that follows a value", () => {
    const text = [
      "---",
      "title: Rewrite it in C# and F#",
      "status: active   # moved on from draft",
      "source: https://example.com/page#section",
      "---",
    ].join("\n");

    expect(parseFrontMatter(text)).toEqual({
      title: "Rewrite it in C# and F#",
      status: "active",
      source: "https://example.com/page#section",
    });
  });

  it("keeps a comment as the value of an empty field, because no value is left to precede it", () => {
    expect(
      parseFrontMatter("---\nsupersedes:            # path of the plan it replaces\n---\n"),
    ).toEqual({
      supersedes: "# path of the plan it replaces",
    });
    expect(parseFrontMatter("---\nsupersedes:\n---\n")).toEqual({ supersedes: "" });
  });

  it("takes the quotes off a value, single or double, however many there are", () => {
    const text = `---\na: "quoted"\nb: 'single'\nc: "with: colon"\nd: it's fine\ne: ""\n---\n`;

    expect(parseFrontMatter(text)).toEqual({
      a: "quoted",
      b: "single",
      c: "with: colon",
      d: "it's fine",
      e: "",
    });
  });

  it("keeps a flow list as text", () => {
    expect(parseFrontMatter("---\nrepos: [example/one, example/two]\nempty: []\n---\n")).toEqual({
      repos: "[example/one, example/two]",
      empty: "[]",
    });
  });

  it("skips lines that are not key: value, and keeps the last of a repeated key", () => {
    const text =
      "---\ntitle: First\n- stray list item\n  indented: no\n\nnot a field\ntitle: Second\n---\n";

    expect(parseFrontMatter(text)).toEqual({ title: "Second" });
  });

  it("reads a file saved with Windows or old Mac line endings, the way a Unix one reads", () => {
    const lines = ["title: Example", "status: draft"];

    expect(parseFrontMatter(`---\n${lines.join("\r\n")}\n---\n`)).toEqual({
      title: "Example",
      status: "draft",
    });
    expect(parseFrontMatter(`---\n${lines.join("\r")}\n---\n`)).toEqual({
      title: "Example",
      status: "draft",
    });
  });

  it.each([
    ["no front matter", "# Just a heading\n\ntitle: not a field\n"],
    ["a block that never closes", "---\ntitle: Example\n# Body\n"],
    ["a block that does not start on the first line", "\n---\ntitle: Example\n---\n"],
    ["a block opened with CRLF", "---\r\ntitle: Example\r\n---\r\n"],
    ["an empty file", ""],
  ])("finds no fields in %s", (_, text) => {
    expect(parseFrontMatter(text)).toEqual({});
  });
});

describe("parseFlowList", () => {
  it.each([
    ["[a, b]", ["a", "b"]],
    ["[owner/one,owner/two]", ["owner/one", "owner/two"]],
    ["['quoted', \"also\"]", ["quoted", "also"]],
    ["owner/name", ["owner/name"]],
    ["[ spaced ,  out ]", ["spaced", "out"]],
    ["[a, , b,]", ["a", "b"]],
    ["[]", []],
    ["", []],
  ])("reads %j as %j", (value, expected) => {
    expect(parseFlowList(value)).toEqual(expected);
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
      related: [],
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
      related: [],
    });
    expect(readEntry("docs/example-project/a.b.md", "")?.title).toBe("a.b");
    expect(readEntry("docs/example-project/x.md", "---\ntitle: ''\n---\n")?.title).toBe("x");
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
