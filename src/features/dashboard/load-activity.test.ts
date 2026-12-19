/**
 * @file Tests for loading the dashboard's activity from files the catalog has already read. The
 * repository is made up.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { githubError } from "@/lib/github/reader/errors";
import { entry } from "@/test/entries";
import { REPO } from "@/test/github";

import { loadActivity } from "./load-activity";

vi.mock("@/lib/github/config", () => ({ getRepoConfig: vi.fn(() => REPO) }));

const entries = [
  entry("plans/alpha/a.md", "title: A", "status: active"),
  entry("docs/beta/b.md", "title: B", "status: current"),
];
const catalog = { sha: "c".repeat(40), entries, drift: [], hasIndex: true };

/**
 * Builds a snapshot of the made-up repository.
 * @param readText - A mock of how a file's text is read.
 * @returns The snapshot.
 */
const snapshot = (readText: ReturnType<typeof vi.fn>) => ({
  sha: "c".repeat(40),
  entries: [...entries.map((e) => e.path), "README.md", "assets/a.png"].map((path) => ({
    path,
    sha: "1".repeat(40),
    size: 1,
  })),
  readText,
});

describe("loadActivity", () => {
  let readText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    readText = vi.fn(async ({ path }: { path: string }) =>
      path.startsWith("plans")
        ? "## Log\n\n- 2026-01-02: shipped [a file](../beta/b.md)"
        : "## Log\n\n- 2026-01-03: second",
    );
  });

  it("reads only the plans and docs and gives the newest entries with a context for each document", async () => {
    const items = await loadActivity(catalog, snapshot(readText) as never);

    expect(readText.mock.calls.map(([file]) => file.path).sort()).toEqual([
      "docs/beta/b.md",
      "plans/alpha/a.md",
    ]);
    expect(items.map((item) => [item.date, item.entry.title])).toEqual([
      ["2026-01-03", "B"],
      ["2026-01-02", "A"],
    ]);
    expect(items[1]?.context.documentPath).toBe("plans/alpha/a.md");
    expect(items[1]?.context.files.has("assets/a.png")).toBe(true);
    expect(items[1]?.context.githubUrl("README.md")).toContain(`/blob/${"c".repeat(40)}/README.md`);
  });

  it("leaves the feed out when GitHub cannot be read, and throws anything else on", async () => {
    const denied = vi.fn().mockRejectedValue(githubError("rate-limited", "slow down"));
    const broken = vi.fn().mockRejectedValue(new Error("not from GitHub"));

    await expect(loadActivity(catalog, snapshot(denied) as never)).resolves.toEqual([]);
    await expect(loadActivity(catalog, snapshot(broken) as never)).rejects.toThrow(
      "not from GitHub",
    );
  });
});
