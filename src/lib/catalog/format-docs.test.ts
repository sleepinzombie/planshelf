/**
 * @file Tests that the example repository on the repository format page is a repository Planshelf shows
 * with no error and no drift, so the page cannot describe a format the code no longer reads.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { datedLogOf } from "@/lib/markdown/dated-log";
import { tagsOf } from "@/lib/markdown/log-tags";

import { listEntries } from "./entries";
import { findDrift, parseIndexRows } from "./index-file";
import { hasKnownStatus } from "./statuses";

const PAGE = readFileSync(join(process.cwd(), "docs/repository-format.md"), "utf8");

/**
 * Reads the example files out of the page: each is a fenced block, opened with four backticks, whose
 * first line names its path as `markdown file=<path>`.
 * @returns The files, by path.
 */
const exampleFiles = (): Map<string, string> =>
  new Map(
    [...PAGE.matchAll(/^````markdown file=(\S+)\n([\s\S]*?)\n````$/gm)].map((match) => [
      match[1] ?? "",
      `${match[2] ?? ""}\n`,
    ]),
  );

describe("the example repository on the format page", () => {
  const files = exampleFiles();
  const entries = listEntries(
    [...files]
      .filter(([path]) => path !== "README.md" && path !== "INDEX.md")
      .map(([path, text]) => ({ path, text })),
  );

  it("has the four files the page promises", () => {
    expect([...files.keys()].sort()).toEqual([
      "INDEX.md",
      "README.md",
      "docs/example-project/how-the-cache-works.md",
      "plans/example-project/2026-01-02-add-a-cache.md",
    ]);
  });

  it("reads as a plan and a doc, with known statuses", () => {
    expect(entries.map((entry) => [entry.type, entry.status])).toEqual([
      ["plan", "active"],
      ["doc", "current"],
    ]);
    expect(entries.every(hasKnownStatus)).toBe(true);
    expect(entries.map((entry) => entry.summary)).toEqual([
      "Keep recent lookups in memory so repeat requests are fast.",
      "The cache keeps the last 100 lookups and drops the oldest first.",
    ]);
  });

  it("has no drift against its index", () => {
    expect(findDrift(entries, parseIndexRows(files.get("INDEX.md") ?? ""))).toEqual([]);
  });

  it("has a dated log, and its newest entry is tagged", () => {
    const log = datedLogOf(files.get("plans/example-project/2026-01-02-add-a-cache.md") ?? "");
    expect(log?.map((entry) => entry.date)).toEqual(["2026-01-05", "2026-01-02"]);
    expect(tagsOf(log?.[0]?.body ?? "").tags).toEqual(["decision", "merged"]);
  });
});
