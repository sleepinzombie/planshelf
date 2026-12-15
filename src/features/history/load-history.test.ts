/**
 * @file Tests for loading a file's history, one of its earlier versions and the comparison of
 * two. The repository is made up. As with documents, what matters is what is never read: a file
 * that is not a plan, a doc or the README, and a commit that did not change the file, must not
 * cause a read.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import type { GitHubErrorKind } from "@/lib/github/reader/errors";

import { readEntry, README_PATH } from "@/lib/catalog/entries";
import { loadChanges, loadComparison, loadHistory, loadVersion } from "./load-history";

const mocks = vi.hoisted(() => ({ loadRepository: vi.fn() }));

const NEW = "c".repeat(40);
const MID = "b".repeat(40);
const OLD = "a".repeat(40);

vi.mock("@/lib/catalog/load", () => ({ loadRepository: mocks.loadRepository }));

describe("the history loaders", () => {
  const entries = [readEntry("plans/alpha/a.md", "---\ntitle: Plan A\nstatus: active\n---\n")!];
  const commits = [NEW, MID, OLD].map((sha) => ({ sha, date: "", author: "", message: sha[0] }));
  let history: ReturnType<typeof vi.fn>;
  let readAt: ReturnType<typeof vi.fn>;

  /**
   * Sets up the repository the loaders read from.
   */
  const repository = () => {
    mocks.loadRepository.mockResolvedValue({
      status: "ok",
      catalog: { sha: "d".repeat(40), entries, drift: [], hasIndex: true },
      snapshot: {
        sha: "d".repeat(40),
        entries: ["plans/alpha/a.md", README_PATH, "INDEX.md"].map((path) => ({
          path,
          sha: "1".repeat(40),
          size: 1,
        })),
        history,
        readAt,
      },
    });
  };

  beforeEach(() => {
    mocks.loadRepository.mockReset();
    history = vi.fn(async () => commits);
    readAt = vi.fn(
      async (path: string, commit: string) => `---\ntitle: At ${commit[0]}\n---\n${path}`,
    );
    repository();
  });

  it("lists the commits of an entry and of the README", async () => {
    expect(await loadHistory("plans/alpha/a.md")).toMatchObject({
      status: "ok",
      entry: { title: "Plan A" },
      commits,
    });
    expect(await loadHistory(README_PATH)).toMatchObject({ status: "ok", entry: null });
  });

  it("asks about nothing that is not an entry or the README, or that the repository does not list", async () => {
    for (const path of ["INDEX.md", "plans/alpha/missing.md", "plans/other/a.md"]) {
      expect(await loadHistory(path)).toEqual({ status: "not-found" });
    }
    expect(history).not.toHaveBeenCalled();
  });

  it("loads a version with its own front matter, and says whether it is the newest", async () => {
    const old = await loadVersion("plans/alpha/a.md", OLD);
    const newest = await loadVersion("plans/alpha/a.md", NEW);

    expect(old).toMatchObject({
      status: "ok",
      isCurrent: false,
      commit: { sha: OLD },
      versionEntry: { title: "At a" },
      entry: { title: "Plan A" },
    });
    expect(newest).toMatchObject({ status: "ok", isCurrent: true });
  });

  it("reads a commit only when it changed the file", async () => {
    expect(await loadVersion("plans/alpha/a.md", "e".repeat(40))).toEqual({ status: "not-found" });
    expect(await loadComparison("plans/alpha/a.md", OLD, "e".repeat(40))).toEqual({
      status: "not-found",
    });
    expect(await loadComparison("plans/alpha/a.md", "e".repeat(40), NEW)).toEqual({
      status: "not-found",
    });
    expect(readAt).not.toHaveBeenCalled();
  });

  it("compares two versions and counts what changed", async () => {
    readAt.mockImplementation(async (_: string, commit: string) =>
      commit === OLD ? "one\ntwo\nthree\n" : "one\n2\nthree\nfour\n",
    );
    const result = await loadComparison("plans/alpha/a.md", OLD, NEW);

    expect(result).toMatchObject({
      status: "ok",
      from: { sha: OLD },
      to: { sha: NEW },
      added: 2,
      removed: 1,
    });
    expect(result.status === "ok" && result.rows?.some((row) => row.type === "add")).toBe(true);
  });

  it("says when versions are too large to compare, instead of failing", async () => {
    readAt.mockImplementation(async (_: string, commit: string) =>
      "x\n".repeat(commit === OLD ? 6000 : 1),
    );

    expect(await loadComparison("plans/alpha/a.md", OLD, NEW)).toMatchObject({
      status: "ok",
      rows: null,
    });
  });

  it("turns a failure of GitHub into a result, and a missing version into not found", async () => {
    for (const kind of ["unauthorized", "rate-limited", "unavailable"] as GitHubErrorKind[]) {
      readAt.mockRejectedValue(Object.assign(new Error("fixed"), { name: "GitHubError", kind }));
      expect(await loadVersion("plans/alpha/a.md", OLD)).toEqual({ status: "error", kind });
    }
    readAt.mockRejectedValue(
      Object.assign(new Error("fixed"), { name: "GitHubError", kind: "not-found" }),
    );
    expect(await loadVersion("plans/alpha/a.md", OLD)).toEqual({ status: "not-found" });
  });

  it("passes on a failure that is not GitHub's, so it keeps its meaning", async () => {
    const failure = new Error("redirect");
    readAt.mockRejectedValue(failure);

    await expect(loadVersion("plans/alpha/a.md", OLD)).rejects.toBe(failure);
  });

  describe("loadChanges", () => {
    const path = "plans/alpha/a.md";
    const none = { since: null, date: null };

    beforeEach(() => {
      readAt.mockImplementation(async (_: string, commit: string) =>
        commit === NEW ? "## A\n\nnew\n" : "## A\n\nold\n",
      );
    });

    it("compares the latest version with the one before it when nothing is asked", async () => {
      const result = await loadChanges(path, none);

      expect(result).toMatchObject({
        status: "ok",
        latest: { sha: NEW },
        since: { sha: MID },
        beforeFirst: false,
        comparison: { tooLarge: false, changes: [{ status: "edited", title: "A" }] },
      });
      expect(readAt.mock.calls.map((call) => call[1])).toEqual([MID, NEW]);
    });

    it("compares with a named version of the file", async () => {
      expect(await loadChanges(path, { since: OLD, date: null })).toMatchObject({
        since: { sha: OLD },
      });
    });

    it("reads nothing when there is nothing to compare, and says so", async () => {
      expect(await loadChanges(path, { since: NEW, date: null })).toMatchObject({
        comparison: { changes: [] },
      });
      history.mockResolvedValue(commits.slice(0, 1));
      expect(await loadChanges(path, none)).toMatchObject({ since: null, comparison: null });
      expect(readAt).not.toHaveBeenCalled();
    });

    it("uses the first version for a date before it, and says so", async () => {
      history.mockResolvedValue(
        commits.map((commit, index) => ({ ...commit, date: `2026-0${3 - index}-15T00:00:00Z` })),
      );

      expect(await loadChanges(path, { since: null, date: "2026-01-01" })).toMatchObject({
        since: { sha: OLD },
        beforeFirst: true,
      });
    });

    it("reads a commit only when it changed the file, and asks about nothing else", async () => {
      expect(await loadChanges(path, { since: "e".repeat(40), date: null })).toEqual({
        status: "not-found",
      });
      expect(await loadChanges("INDEX.md", none)).toEqual({ status: "not-found" });
      expect(readAt).not.toHaveBeenCalled();
    });

    it("turns a failure of GitHub into a result", async () => {
      readAt.mockRejectedValue(
        Object.assign(new Error("fixed"), { name: "GitHubError", kind: "rate-limited" }),
      );

      expect(await loadChanges(path, none)).toEqual({ status: "error", kind: "rate-limited" });
    });
  });
});
