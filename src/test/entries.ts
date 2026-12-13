/**
 * @file Made-up entries for tests, built the way the app reads them from front matter.
 */

import { readEntry, type Entry } from "@/lib/catalog/entries";

/**
 * Builds an entry from a path and some front matter fields.
 * @param path - The entry's path.
 * @param fields - Front matter lines, such as `status: draft`.
 * @returns The entry.
 * @example
 * entry("plans/alpha/2026-01-01-a.md", "title: A", "status: active", "created: 2026-01-01");
 */
export const entry = (path: string, ...fields: string[]): Entry =>
  readEntry(path, `---\n${fields.join("\n")}\n---\n`)!;

/** Two projects with plans and docs in every status, and one doc with no front matter at all. */
export const everyStatusEntries = [
  entry("plans/alpha/2026-01-03-c.md", "title: C", "status: draft", "created: 2026-01-03"),
  entry("plans/alpha/2026-01-01-a.md", "title: A", "status: active", "created: 2026-01-01"),
  entry("plans/alpha/2026-01-02-b.md", "title: B", "status: active", "created: 2026-01-02"),
  entry("plans/alpha/2025-12-01-old.md", "title: Old", "status: done", "created: 2025-12-01"),
  entry(
    "docs/alpha/notes.md",
    "title: Notes",
    "status: current",
    "kind: reference",
    "updated: 2026-01-09",
  ),
  entry(
    "docs/alpha/design.md",
    "title: Design",
    "status: archived",
    "kind: write-up",
    "updated: 2026-01-05",
  ),
  entry("plans/beta/2026-01-04-x.md", "title: X", "status: abandoned", "created: 2026-01-04"),
  entry(
    "docs/beta/ref.md",
    "title: Ref",
    "status: outdated",
    "kind: reference",
    "updated: 2026-01-06",
  ),
  entry("plans/beta/2026-01-05-odd.md", "title: Odd", "status: current", "created: 2026-01-05"),
  entry("docs/beta/bare.md", "title: Bare"),
];

/** Two projects: two plans and a doc in the first, and in the second a draft and a plan with a status only docs have. */
export const twoProjectEntries = [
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
