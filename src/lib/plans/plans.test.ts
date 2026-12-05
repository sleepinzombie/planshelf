/**
 * @file Tests for the front matter parser, the entry listing, the index file and the drift
 * checks, run against made-up files that copy the quirks of real ones: an unquoted colon in a
 * title, a `#` in a title, flow lists, empty fields and files with no front matter at all.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createReader } from "@/lib/github/client";

import { listEntries, locateEntry, readEntry } from "./entries";
import { parseFlowList, parseFrontMatter, stripFrontMatter } from "./front-matter";
import { findDrift, parseIndexRows } from "./index-file";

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

describe("stripFrontMatter", () => {
  it.each([
    ["---\ntitle: Example\n---\n# Body", "# Body"],
    ["---\ntitle: Example\n---   \n\n# Body", "\n# Body"],
    ["---\ntitle: Example\n---", ""],
    ["---\n---\n# Body", "---\n---\n# Body"],
    ["# No front matter\n", "# No front matter\n"],
    ["---\ntitle: never closes\n# Body", "---\ntitle: never closes\n# Body"],
    ["", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(stripFrontMatter(input)).toBe(expected);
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

describe("parseIndexRows", () => {
  const index = [
    "# Index",
    "",
    "## example-project",
    "",
    "| Status | Created | Updated | Plan |",
    "| --- | --- | --- | --- |",
    "| ![active](https://img.example/badge/active.svg) | 2026-01-02 | 2026-01-05 | [A plan: with a colon](plans/example-project/a.md) |",
    "| ![draft](https://img.example/badge/draft.svg) | 2026-01-03 | 2026-01-03 | [Another](plans/example-project/b.md) |",
    "| no badge on this row | 2026-01-03 | 2026-01-03 | [Third](plans/example-project/c.md) |",
    "| ![current](x) | reference | 2026-01-04 | [A doc](docs/example-project/d.md) |",
    "",
    "Prose that links [a plan](plans/example-project/prose.md) is not a row.",
    "",
    "```",
    "| ![draft](x) | 2026-01-01 | 2026-01-01 | [Example](plans/example-project/in-a-fence.md) |",
    "```",
    "",
    "| Not an entry | [Elsewhere](https://example.com/plans/x.md) |",
  ].join("\n");

  it("maps each linked entry to the status in its badge, and nothing else", () => {
    expect([...parseIndexRows(index)]).toEqual([
      ["plans/example-project/a.md", "active"],
      ["plans/example-project/b.md", "draft"],
      ["plans/example-project/c.md", ""],
      ["docs/example-project/d.md", "current"],
    ]);
  });

  it("lets a later row win when a path appears twice", () => {
    const twice = "| ![draft](x) | [A](plans/p/a.md) |\n| ![done](x) | [A again](plans/p/a.md) |\n";

    expect([...parseIndexRows(twice)]).toEqual([["plans/p/a.md", "done"]]);
    expect(parseIndexRows("").size).toBe(0);
  });
});

describe("findDrift", () => {
  /**
   * Builds an entry with a given status.
   * @param path - The entry's path.
   * @param status - Its status.
   * @returns The entry.
   */
  const entry = (path: string, status: string) => readEntry(path, `---\nstatus: ${status}\n---\n`)!;
  const entries = [
    entry("plans/alpha/a.md", "active"),
    entry("plans/alpha/b.md", "draft"),
    entry("plans/beta/c.md", "done"),
  ];

  it("finds nothing when the files and the index agree", () => {
    const rows = new Map([
      ["plans/alpha/a.md", "active"],
      ["plans/alpha/b.md", "draft"],
      ["plans/beta/c.md", "done"],
    ]);

    expect(findDrift(entries, rows)).toEqual([]);
  });

  it("finds a file with no row, a status that differs and a row with no file", () => {
    const rows = new Map([
      ["plans/alpha/a.md", "draft"],
      ["plans/beta/c.md", "done"],
      ["plans/beta/gone.md", "draft"],
    ]);

    expect(findDrift(entries, rows).map((problem) => [problem.kind, problem.message])).toEqual([
      ["status-differs", "plans/alpha/a.md is 'active' in its file but 'draft' in INDEX.md"],
      ["missing-row", "plans/alpha/b.md has no row in INDEX.md"],
      ["missing-file", "INDEX.md links plans/beta/gone.md, which does not exist"],
    ]);
  });

  it("limits the check to one project when asked", () => {
    const rows = new Map([["plans/beta/gone.md", "draft"]]);

    expect(findDrift(entries, rows, "alpha").map((problem) => problem.path)).toEqual([
      "plans/alpha/a.md",
      "plans/alpha/b.md",
    ]);
    expect(findDrift(entries, rows, "beta").map((problem) => problem.path)).toEqual([
      "plans/beta/c.md",
      "plans/beta/gone.md",
    ]);
  });

  it("calls every file undocumented when there is no index at all", () => {
    expect(findDrift(entries, new Map()).map((problem) => problem.kind)).toEqual([
      "missing-row",
      "missing-row",
      "missing-row",
    ]);
  });
});

describe("loadCatalog", () => {
  const REPO = { owner: "example-owner", name: "example-plans" };
  const BASE = "https://api.github.com/repos/example-owner/example-plans";
  const HEAD = "a".repeat(40);

  let files: Record<string, string>;
  let blobCalls: number;
  let treeCalls: number;

  /**
   * A made-up blob SHA for a path.
   * @param path - The file's path.
   * @returns A 40-digit SHA that is the same for the same path and text.
   */
  const blobSha = (path: string) => {
    let hash = 7;
    for (const char of path + files[path]) {
      hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    }
    return hash.toString(16).padStart(40, "0");
  };

  /**
   * Answers the GitHub endpoints the reader calls, from {@link files}.
   * @param input - The requested URL.
   * @returns The fake response.
   */
  const fakeFetch = async (input: RequestInfo | URL): Promise<Response> => {
    const url = String(input);
    if (url === `${BASE}/commits/HEAD`) {
      return new Response(HEAD, { headers: { etag: `"${HEAD}"` } });
    }
    if (url.startsWith(`${BASE}/git/trees/`)) {
      treeCalls += 1;
      return Response.json({
        truncated: false,
        tree: Object.keys(files).map((path) => ({
          path,
          mode: "100644",
          type: "blob",
          sha: blobSha(path),
          size: files[path]?.length ?? 0,
        })),
      });
    }
    const path = Object.keys(files).find((candidate) =>
      url.endsWith(`/git/blobs/${blobSha(candidate)}`),
    );
    if (path) {
      blobCalls += 1;
      return new Response(files[path]);
    }
    return new Response(null, { status: 404 });
  };

  /**
   * Loads the catalog from a fresh copy of the module, so nothing is left over from before.
   * @returns The catalog.
   */
  const load = async () => {
    vi.resetModules();
    const { loadCatalog } = await import("./catalog");
    const snapshot = await createReader({ repo: REPO, fetchImpl: fakeFetch }).openSnapshot("t");
    return { loadCatalog, snapshot, catalog: await loadCatalog(snapshot) };
  };

  beforeEach(() => {
    blobCalls = 0;
    treeCalls = 0;
    files = {
      "README.md": "# Readme\n",
      "templates/plan.md": "---\ntitle: Template\n---\n",
      "plans/example/2026-01-02-a.md": "---\ntitle: A: the plan\nstatus: active\n---\n",
      "plans/example/2026-01-03-b.md": "---\ntitle: B\nstatus: draft\n---\n",
      "docs/example/notes.md": "---\ntitle: Notes\nkind: reference\nstatus: current\n---\n",
      "INDEX.md": [
        "| Status | Created | Updated | Plan |",
        "| --- | --- | --- | --- |",
        "| ![active](x) | 2026-01-02 | 2026-01-02 | [A](plans/example/2026-01-02-a.md) |",
        "| ![done](x) | 2026-01-03 | 2026-01-03 | [B](plans/example/2026-01-03-b.md) |",
      ].join("\n"),
    };
  });

  it("lists every entry and reports where the index disagrees", async () => {
    const { catalog } = await load();

    expect(catalog.sha).toBe(HEAD);
    expect(catalog.hasIndex).toBe(true);
    expect(catalog.entries.map((entry) => [entry.path, entry.title, entry.status])).toEqual([
      ["plans/example/2026-01-02-a.md", "A: the plan", "active"],
      ["plans/example/2026-01-03-b.md", "B", "draft"],
      ["docs/example/notes.md", "Notes", "current"],
    ]);
    expect(catalog.drift.map((problem) => problem.message)).toEqual([
      "plans/example/2026-01-03-b.md is 'draft' in its file but 'done' in INDEX.md",
      "docs/example/notes.md has no row in INDEX.md",
    ]);
  });

  it("reads only the index and the entries, and each of them once", async () => {
    await load();

    expect(blobCalls).toBe(4);
  });

  it("reuses the catalog for the same commit without reading anything again", async () => {
    const { loadCatalog, snapshot, catalog } = await load();
    blobCalls = 0;
    treeCalls = 0;

    expect(await loadCatalog(snapshot)).toBe(catalog);
    expect(blobCalls + treeCalls).toBe(0);
  });

  it("reports every file as undocumented when the repository has no index", async () => {
    delete files["INDEX.md"];
    const { catalog } = await load();

    expect(catalog.hasIndex).toBe(false);
    expect(catalog.drift.map((problem) => problem.kind)).toEqual([
      "missing-row",
      "missing-row",
      "missing-row",
    ]);
  });
});
