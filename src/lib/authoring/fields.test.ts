/**
 * @file Tests for writing, checking and changing front matter, including the lines a change must
 * leave alone.
 */

import { describe, expect, it } from "vitest";

import { parseFrontMatter } from "@/lib/catalog/front-matter";
import { dataLines } from "@/lib/text/lines";

import { editLines, formatFlowList, isIsoDate, renderFrontMatter, validateFields } from "./fields";

describe("renderFrontMatter", () => {
  it("writes a plan's keys in order, leaving an empty value bare", () => {
    expect(
      renderFrontMatter("plan", {
        title: "A plan",
        project: "alpha",
        repos: "[example-owner/example-repo]",
        status: "draft",
        created: "2026-04-01",
        updated: "2026-04-01",
      }),
    ).toBe(
      "---\ntitle: A plan\nproject: alpha\nrepos: [example-owner/example-repo]\nstatus: draft\ncreated: 2026-04-01\nupdated: 2026-04-01\nsupersedes:\nsource:\n---\n",
    );
  });

  it("gives a doc its kind and related keys", () => {
    const text = renderFrontMatter("doc", {
      title: "A",
      kind: "reference",
      related: "[docs/a/b.md]",
    });
    expect(text.split("\n").map((line) => line.split(":")[0])).toEqual([
      "---",
      "title",
      "project",
      "repos",
      "kind",
      "status",
      "created",
      "updated",
      "supersedes",
      "related",
      "source",
      "---",
      "",
    ]);
  });

  it("reads back as it was written", () => {
    const fields = parseFrontMatter(
      renderFrontMatter("plan", {
        title: "C# rewrite: phase 2",
        status: "active",
        repos: "[a/b, c/d]",
      }),
    );
    expect(fields.title).toBe("C# rewrite: phase 2");
    expect(fields.repos).toBe("[a/b, c/d]");
  });
});

describe("validateFields", () => {
  it("accepts good values", () => {
    expect(
      validateFields("doc", {
        title: "Notes",
        status: "outdated",
        kind: "decision",
        repos: "[example-owner/example-repo]",
        supersedes: "docs/alpha/old.md",
        related: "[plans/alpha/2026-01-01-a.md, docs/alpha/b.md]",
      }),
    ).toEqual([]);
  });

  it("refuses a status or kind that its type does not have", () => {
    expect(validateFields("plan", { status: "current" })[0]?.message).toContain(
      "must be one of active",
    );
    expect(validateFields("doc", { status: "draft" })[0]?.field).toBe("status");
    expect(validateFields("doc", { kind: "essay" })[0]?.message).toContain("write-up");
  });

  it("refuses an empty title and a key the type does not have", () => {
    expect(validateFields("plan", { title: "  " })[0]?.message).toBe("title is required");
    expect(validateFields("plan", { kind: "reference" })[0]?.message).toBe(
      "kind is not a field of this type",
    );
  });

  it.each([
    ["a line break, which would add a key", "Title\nstatus: done"],
    ["a comment start", "Plan #5 of ten"],
    ["a leading hash", "# Plan"],
    ["a leading quote", '"Plan'],
    ["a trailing quote", "The 'plan'"],
  ])("refuses a title with %s", (_name, title) => {
    expect(validateFields("plan", { title })).toHaveLength(1);
  });

  it("allows a hash that is not after a space", () => {
    expect(
      validateFields("plan", { title: "C# rewrite", source: "https://example.com/a#b" }),
    ).toEqual([]);
  });

  it("checks repositories, paths and dates", () => {
    expect(validateFields("plan", { repos: "[not a repo]" })).toHaveLength(1);
    expect(validateFields("plan", { supersedes: "notes/a.md" })).toHaveLength(1);
    expect(validateFields("doc", { related: "[docs/a/b.md, elsewhere.md]" })).toHaveLength(1);
    expect(validateFields("plan", { created: "2026-02-30" })).toHaveLength(1);
    expect(validateFields("plan", { project: "Not Kebab" })).toHaveLength(1);
  });
});

describe("values that would be read back as more than one line", () => {
  // The reader splits on all of these.
  it.each(["\n", "\r", "\r\n", "\v", "\f", "\x1c", "\x1d", "\x1e", "\x85", "\u2028", "\u2029"])(
    "refuses %j in any field, so a value cannot add a key of its own",
    (separator) => {
      for (const key of ["title", "source", "repos", "supersedes", "related"]) {
        const problems = validateFields("doc", { [key]: `value${separator}status: archived` });
        expect(problems.length, key).toBeGreaterThan(0);
      }
    },
  );

  it("refuses every character that the reader would split a line at", () => {
    // Found by trying every UTF-16 code unit, so a character added to the reader's set is covered
    // without anyone remembering to list it here.
    const splitting = Array.from({ length: 0x10000 }, (_, code) =>
      String.fromCharCode(code),
    ).filter((char) => dataLines(`a${char}b`).length > 1);
    expect(splitting.length).toBeGreaterThanOrEqual(9);
    for (const char of splitting) {
      expect(validateFields("plan", { source: `a${char}b` }), JSON.stringify(char)).toHaveLength(1);
    }
  });

  it("refuses other control characters, and allows a tab", () => {
    for (const control of ["\0", "\x01", "\x08", "\x1b", "\x7f"]) {
      expect(validateFields("plan", { source: `a${control}b` })).toHaveLength(1);
    }
    expect(validateFields("plan", { source: "a\tb" })).toEqual([]);
  });

  it("reads a value that is accepted back as written, on one line", () => {
    const title = "Plan: a | b, c & d <e> 日本語 \u00e9";
    const fields = parseFrontMatter(renderFrontMatter("plan", { title, source: "s" }));
    expect(validateFields("plan", { title })).toEqual([]);
    expect(fields.title).toBe(title);
    expect(Object.keys(fields)).toEqual([
      "title",
      "project",
      "repos",
      "status",
      "created",
      "updated",
      "supersedes",
      "source",
    ]);
  });
});

describe("a title is also a link in the index", () => {
  it.each([
    ["a link that points at another entry", "x](docs/alpha/notes.md) y"],
    ["the start of a link", "see ](this"],
    ["a trailing backslash, which would escape the bracket", "ends with a backslash\\"],
  ])("refuses %s", (_name, title) => {
    expect(validateFields("plan", { title })).toHaveLength(1);
  });

  it("allows brackets and parentheses that do not form a link", () => {
    for (const title of ["[WIP] a plan", "a (b) c", "a [b] (c)", "a ] b ( c"]) {
      expect(validateFields("plan", { title }), title).toEqual([]);
    }
  });
});

describe("paths in front matter", () => {
  it.each([
    "plans/../README.md",
    "plans/./a.md",
    "docs/../../x.md",
    "plans/a/../b.md",
    "plans/a%2e%2e/b.md",
    "plans\\a\\b.md",
    "/plans/a/b.md",
    "plans/a/b.md/",
    "plans/a/.hidden.md",
    "plans/é/b.md",
    "INDEX.md",
  ])("refuses %j as what an entry replaces or relates to", (path) => {
    expect(validateFields("doc", { supersedes: path })).toHaveLength(1);
    expect(validateFields("doc", { related: `[${path}]` })).toHaveLength(1);
  });

  it("accepts the path of a plan or a doc", () => {
    expect(
      validateFields("doc", { supersedes: "plans/a/2026-01-01-b.md", related: "[docs/a/b.md]" }),
    ).toEqual([]);
  });
});

describe("isIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("26-02-28")).toBe(false);
  });
});

describe("formatFlowList", () => {
  it("writes a list in brackets", () => {
    expect(formatFlowList(["a/b", "c/d"])).toBe("[a/b, c/d]");
    expect(formatFlowList([])).toBe("[]");
  });
});

describe("editLines", () => {
  const lines = [
    "title: A",
    "status: draft   # agreed",
    "reviewer: someone",
    "updated: 2026-01-01",
  ];

  it("changes only the line that is named and leaves comments and unknown keys alone", () => {
    expect(editLines("plan", lines, { title: "B" })).toEqual([
      "title: B",
      "status: draft   # agreed",
      "reviewer: someone",
      "updated: 2026-01-01",
    ]);
  });

  it("leaves every line alone when nothing changes", () => {
    expect(editLines("plan", lines, {})).toEqual(lines);
  });

  it("changes the last line when a key is repeated, as the reader does", () => {
    expect(editLines("plan", ["status: draft", "status: active"], { status: "done" })).toEqual([
      "status: draft",
      "status: done",
    ]);
  });

  it("puts a missing key after the nearest key before it in the type's order", () => {
    expect(editLines("plan", lines, { supersedes: "plans/a/b.md" })).toEqual([
      "title: A",
      "status: draft   # agreed",
      "reviewer: someone",
      "updated: 2026-01-01",
      "supersedes: plans/a/b.md",
    ]);
  });

  it("puts a key before the nearest one after it when none comes before", () => {
    expect(editLines("plan", ["status: draft"], { title: "A" })).toEqual([
      "title: A",
      "status: draft",
    ]);
  });

  it("appends a key when the block has none of the known ones", () => {
    expect(editLines("plan", ["reviewer: someone"], { title: "A" })).toEqual([
      "reviewer: someone",
      "title: A",
    ]);
  });

  it("leaves an empty value bare", () => {
    expect(editLines("plan", ["source: elsewhere"], { source: "" })).toEqual(["source:"]);
  });
});
