/**
 * @file Tests for reading a file's history and its earlier versions. GitHub is replaced by a fake
 * `fetch`, and the repository is made up. What matters is what is asked of GitHub: only a file the
 * snapshot lists and a commit SHA are ever sent, and nothing is asked twice.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createReader, isGitHubError } from "./client";

const REPO = { owner: "example-owner", name: "example-plans" };
const BASE = "https://api.github.com/repos/example-owner/example-plans";
const HEAD = "a".repeat(40);
const FILE_SHA = "1".repeat(40);
const OLD = "b".repeat(40);
const NEW = "c".repeat(40);
const PATH = "plans/alpha/2026-01-01-a b.md";

let requested: string[];
let accepts: string[];
let historyBody: unknown;
let versionStatus: number;
let versionBody: string;

/**
 * Answers the GitHub endpoints the reader calls, with one file in the tree.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake response.
 */
const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  requested.push(url);
  accepts.push(new Headers(init?.headers).get("accept") ?? "");
  if (url === `${BASE}/commits/HEAD`) {
    return new Response(HEAD, { headers: { etag: `"${HEAD}"` } });
  }
  if (url.startsWith(`${BASE}/git/trees/`)) {
    return Response.json({
      truncated: false,
      tree: [{ path: PATH, mode: "100644", type: "blob", sha: FILE_SHA, size: 5 }],
    });
  }
  if (url.startsWith(`${BASE}/commits?`)) {
    return Response.json(historyBody);
  }
  if (url.startsWith(`${BASE}/contents/`)) {
    return new Response(versionBody, { status: versionStatus });
  }
  return new Response(null, { status: 404 });
};

/**
 * Builds one commit the way GitHub lists it.
 * @param sha - The commit's SHA.
 * @param message - The commit message.
 * @param date - The author date.
 * @returns The element of the list.
 */
const commit = (sha: string, message: string, date = "2026-01-02T03:04:05Z") => ({
  sha,
  commit: { message, author: { name: "Example Author", date } },
});

/**
 * Opens a snapshot with a fresh reader.
 * @returns The snapshot.
 */
const open = () => createReader({ repo: REPO, fetchImpl: fakeFetch }).openSnapshot("token");

/**
 * Counts the requests whose address starts with a prefix.
 * @param prefix - The start of an address.
 * @returns How many there were.
 */
const count = (prefix: string): number => requested.filter((url) => url.startsWith(prefix)).length;

beforeEach(() => {
  requested = [];
  accepts = [];
  historyBody = [commit(NEW, "Second\n\nBody text"), commit(OLD, "First")];
  versionStatus = 200;
  versionBody = "old text";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("history", () => {
  it("asks for the file's commits at the snapshot's head, with the path encoded", async () => {
    const snapshot = await open();
    const commits = await snapshot.history(PATH);

    expect(requested).toContain(
      `${BASE}/commits?sha=${HEAD}&path=plans%2Falpha%2F2026-01-01-a%20b.md&per_page=100`,
    );
    expect(commits).toEqual([
      { sha: NEW, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "Second" },
      { sha: OLD, date: "2026-01-02T03:04:05Z", author: "Example Author", message: "First" },
    ]);
  });

  it("asks only once for a file, however often and however many at the same moment", async () => {
    const snapshot = await open();
    await Promise.all([snapshot.history(PATH), snapshot.history(PATH)]);
    await snapshot.history(PATH);

    expect(count(`${BASE}/commits?`)).toBe(1);
  });

  it("asks about nothing but the files the snapshot lists", async () => {
    const snapshot = await open();
    const before = requested.length;
    const failure = await snapshot.history("plans/alpha/other.md").catch((error) => error);

    expect(isGitHubError(failure) && failure.kind).toBe("not-found");
    expect(requested).toHaveLength(before);
  });

  it("drops what cannot be used and cuts what is long", async () => {
    historyBody = [
      { sha: "not a sha", commit: { message: "bad" } },
      null,
      commit(NEW, "x".repeat(500), "yesterday"),
      { sha: OLD },
    ];
    const snapshot = await open();
    const commits = await snapshot.history(PATH);

    expect(commits).toHaveLength(2);
    expect(commits[0]).toMatchObject({ date: "", author: "Example Author" });
    expect(commits[0]!.message).toHaveLength(200);
    expect(commits[1]).toEqual({ sha: OLD, date: "", author: "", message: "" });
  });

  it("fails clearly when GitHub does not answer with a list", async () => {
    historyBody = { message: "unexpected" };
    const snapshot = await open();
    const failure = await snapshot.history(PATH).catch((error) => error);

    expect(isGitHubError(failure) && failure.kind).toBe("invalid");
  });
});

describe("readAt", () => {
  it("reads the file at the commit as raw text, with the path encoded", async () => {
    const snapshot = await open();

    expect(await snapshot.readAt(PATH, OLD)).toBe("old text");
    expect(requested).toContain(`${BASE}/contents/plans/alpha/2026-01-01-a%20b.md?ref=${OLD}`);
    expect(accepts.at(-1)).toBe("application/vnd.github.raw+json");
  });

  it("asks only once for a version, and keeps versions apart", async () => {
    const snapshot = await open();
    await Promise.all([snapshot.readAt(PATH, OLD), snapshot.readAt(PATH, OLD)]);
    await snapshot.readAt(PATH, OLD);
    versionBody = "new text";

    expect(await snapshot.readAt(PATH, NEW)).toBe("new text");
    expect(await snapshot.readAt(PATH, OLD)).toBe("old text");
    expect(count(`${BASE}/contents/`)).toBe(2);
  });

  it("refuses anything that is not a commit SHA before asking GitHub", async () => {
    const snapshot = await open();
    const before = requested.length;

    for (const bad of ["main", "HEAD", `${OLD}/../x`, `${OLD}&x=1`, OLD.toUpperCase(), "", "abc"]) {
      const failure = await Promise.resolve()
        .then(() => snapshot.readAt(PATH, bad))
        .catch((error) => error);
      expect(isGitHubError(failure) && failure.kind).toBe("invalid");
    }
    expect(requested).toHaveLength(before);
  });

  it("asks about nothing but the files the snapshot lists", async () => {
    const snapshot = await open();
    const before = requested.length;
    const failure = await snapshot.readAt("plans/alpha/../../x.md", OLD).catch((error) => error);

    expect(isGitHubError(failure) && failure.kind).toBe("not-found");
    expect(requested).toHaveLength(before);
  });

  it("says not found when the file did not exist at that commit", async () => {
    versionStatus = 404;
    const snapshot = await open();
    const failure = await snapshot.readAt(PATH, OLD).catch((error) => error);

    expect(isGitHubError(failure) && failure.kind).toBe("not-found");
  });

  it("refuses a version larger than the reader's limit", async () => {
    versionBody = "x".repeat(2 * 1024 * 1024);
    const snapshot = await open();
    const failure = await snapshot.readAt(PATH, OLD).catch((error) => error);

    expect(isGitHubError(failure) && failure.kind).toBe("invalid");
  });
});
