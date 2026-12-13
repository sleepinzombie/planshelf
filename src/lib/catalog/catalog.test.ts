/**
 * @file Tests for building the catalog from a snapshot of the repository, run against a fake
 * GitHub.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createReader } from "@/lib/github/reader/reader";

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
