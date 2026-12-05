/**
 * @file Tests for the paths that lead to a document, and for loading one. The repository is made
 * up. The point of the loader's tests is what is never read: a path that is not an entry of the
 * repository must not cause a single file to be fetched.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/client";

import { readEntry } from "./entries";
import { README_PATH, githubFileUrl, parseViewPath, viewHref } from "./routes";

const mocks = vi.hoisted(() => ({ loadRepository: vi.fn() }));

vi.mock("./load", () => ({ loadRepository: mocks.loadRepository }));

import { loadDocument, repoContextFor } from "./document";

describe("parseViewPath", () => {
  it.each([
    [["plans", "example-project", "2026-01-01-a.md"], "plans/example-project/2026-01-01-a.md"],
    [["docs", "example-project", "notes.v2.md"], "docs/example-project/notes.v2.md"],
    [["docs", "ünï-project", "ünï.md"], "docs/ünï-project/ünï.md"],
  ])("accepts %j", (segments, path) => {
    expect(parseViewPath(segments)).toBe(path);
  });

  it.each<[string, string[]]>([
    ["nothing", []],
    ["the wrong depth", ["plans", "a.md"]],
    ["too deep", ["plans", "p", "nested", "a.md"]],
    ["a folder that is not plans or docs", ["templates", "p", "a.md"]],
    ["the README", ["README.md"]],
    ["a file that is not Markdown", ["plans", "p", "a.txt"]],
    ["a dot-dot part", ["plans", "..", "a.md"]],
    ["a dot part", ["plans", ".", "a.md"]],
    ["an empty part", ["plans", "", "a.md"]],
    ["a part that holds a slash", ["plans", "p/../../x", "a.md"]],
    ["a part that holds a backslash", ["plans", "p\\q", "a.md"]],
    ["a part that holds a control character", ["plans", "p", "a\u0000.md"]],
    ["a part that holds a newline", ["plans", "p", "a\n.md"]],
    ["a very long part", ["plans", "p", `${"a".repeat(300)}.md`]],
  ])("refuses %s", (_, segments) => {
    expect(parseViewPath(segments)).toBeNull();
  });
});

describe("viewHref and githubFileUrl", () => {
  it("encode each part of a path on its own and keep the slashes", () => {
    expect(viewHref("plans/a b/c#d?.md")).toBe("/view/plans/a%20b/c%23d%3F.md");
    expect(
      githubFileUrl({ owner: "example-owner", name: "example-plans" }, "abc123", "plans/a b/c.md"),
    ).toBe("https://github.com/example-owner/example-plans/blob/abc123/plans/a%20b/c.md");
  });

  it("make addresses that parseViewPath reads back as the same path", () => {
    const path = "docs/ünï project/a #1.md";
    const segments = viewHref(path)
      .slice("/view/".length)
      .split("/")
      .map((part) => decodeURIComponent(part));

    expect(parseViewPath(segments)).toBe(path);
  });
});

describe("loadDocument", () => {
  /**
   * Builds an entry from a path and some front matter fields.
   * @param path - The entry's path.
   * @param fields - Front matter lines.
   * @returns The entry.
   */
  const entry = (path: string, ...fields: string[]) =>
    readEntry(path, `---\n${fields.join("\n")}\n---\n`)!;
  const entries = [
    entry("plans/alpha/a.md", "title: Plan A", "status: active"),
    entry("docs/alpha/b.md", "title: Doc B", "status: current"),
  ];
  /**
   * A file of the made-up repository's tree.
   * @param path - The file's path.
   * @returns The tree entry.
   */
  const treeFile = (path: string) => ({
    path,
    sha: path.length.toString(16).padStart(40, "0"),
    size: 1,
  });
  let readText: ReturnType<typeof vi.fn>;

  /**
   * Sets up the repository the loader reads from.
   * @param extra - Files in the tree that are not entries.
   */
  const repository = (extra: string[] = [README_PATH, "templates/plan.md"]) => {
    mocks.loadRepository.mockResolvedValue({
      status: "ok",
      catalog: { sha: "c".repeat(40), entries, drift: [], hasIndex: true },
      snapshot: {
        sha: "c".repeat(40),
        entries: [...entries.map((e) => treeFile(e.path)), ...extra.map(treeFile)],
        readText,
      },
    });
  };

  beforeEach(() => {
    mocks.loadRepository.mockReset();
    readText = vi.fn(async (file: { path: string }) => `text of ${file.path}`);
  });

  it("loads an entry with its fields, its text, the commit and every title", async () => {
    repository();
    const result = await loadDocument("plans/alpha/a.md");

    expect(result).toMatchObject({
      status: "ok",
      path: "plans/alpha/a.md",
      text: "text of plans/alpha/a.md",
      sha: "c".repeat(40),
      entry: { title: "Plan A", status: "active" },
    });
    expect(result.status === "ok" && [...result.titles]).toEqual([
      ["plans/alpha/a.md", "Plan A"],
      ["docs/alpha/b.md", "Doc B"],
    ]);
  });

  it("lists every file of the repository, not only the entries, for the links and images in a document", async () => {
    repository();
    const result = await loadDocument("plans/alpha/a.md");

    expect(result.status === "ok" && [...result.files].sort()).toEqual([
      "README.md",
      "docs/alpha/b.md",
      "plans/alpha/a.md",
      "templates/plan.md",
    ]);
  });

  it("builds the context a document is rendered in, with GitHub addresses at the commit that was read", async () => {
    repository();
    const result = await loadDocument("plans/alpha/a.md");
    if (result.status !== "ok") {
      throw new Error("The document did not load.");
    }
    const context = repoContextFor(result, { owner: "example-owner", name: "example-plans" });

    expect(context.documentPath).toBe("plans/alpha/a.md");
    expect([...context.entries].sort()).toEqual(["docs/alpha/b.md", "plans/alpha/a.md"]);
    expect(context.files.has("templates/plan.md")).toBe(true);
    expect(context.entries.has("templates/plan.md")).toBe(false);
    expect(context.githubUrl("templates/plan.md")).toBe(
      `https://github.com/example-owner/example-plans/blob/${"c".repeat(40)}/templates/plan.md`,
    );
  });

  it("loads the README, which has no entry", async () => {
    repository();

    expect(await loadDocument(README_PATH)).toMatchObject({
      status: "ok",
      entry: null,
      text: "text of README.md",
    });
  });

  it.each([
    ["a file that is not in the repository", "plans/alpha/missing.md"],
    ["a file that is in the repository but is not an entry", "templates/plan.md"],
    ["a path that tries to leave the folder", "plans/alpha/../../secret.md"],
    ["a path with a different case", "PLANS/alpha/a.md"],
    ["an empty path", ""],
  ])("says not found for %s, without reading any file", async (_, path) => {
    repository();

    expect(await loadDocument(path)).toEqual({ status: "not-found" });
    expect(readText).not.toHaveBeenCalled();
  });

  it("says not found for the README when the repository has none", async () => {
    repository(["templates/plan.md"]);

    expect(await loadDocument(README_PATH)).toEqual({ status: "not-found" });
    expect(readText).not.toHaveBeenCalled();
  });

  it("passes on a failure to read the repository", async () => {
    mocks.loadRepository.mockResolvedValue({ status: "error", kind: "unavailable" });

    expect(await loadDocument("plans/alpha/a.md")).toEqual({
      status: "error",
      kind: "unavailable",
    });
  });

  it.each<GitHubErrorKind>(["unauthorized", "not-found", "invalid"])(
    "turns a %s failure while reading the file into a result",
    async (kind) => {
      repository();
      readText.mockRejectedValue(Object.assign(new Error("fixed"), { name: "GitHubError", kind }));

      expect(await loadDocument("plans/alpha/a.md")).toEqual({ status: "error", kind });
    },
  );

  it("throws anything else on", async () => {
    repository();
    const failure = new Error("not from GitHub");
    readText.mockRejectedValue(failure);

    await expect(loadDocument("plans/alpha/a.md")).rejects.toBe(failure);
  });
});
