/**
 * @file Tests for the repository reader, run against a fake GitHub that honours conditional
 * requests and counts every call, so "unchanged files are not fetched again" can be checked
 * exactly.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createReader, isGitHubError, type GitHubErrorKind, type TreeEntry } from "./client";
import { getRepoConfig } from "./config";

const REPO = { owner: "example-owner", name: "example-plans" };
const TOKEN = "ghu_madeUpUserToken";
const OTHER_TOKEN = "ghu_madeUpOtherToken";
const BASE = "https://api.github.com/repos/example-owner/example-plans";

/**
 * A made-up 40-digit object name.
 * @param n - A number that makes it different from the others.
 * @returns The name.
 */
const sha = (n: number) => n.toString(16).padStart(40, "0");

/** A file in the fake repository. */
type FakeFile = { path: string; text: string; mode?: string; type?: string };

/** What the fake GitHub holds and answers, changed per test. */
type FakeGitHub = {
  head: string;
  files: FakeFile[];
  truncated: boolean;
  // Tokens that may read the repository. Anyone else gets a 404, as GitHub answers.
  allowed: Set<string>;
  failWith?: number;
  rateLimited?: boolean;
  headBody?: string;
};

let github: FakeGitHub;
let calls: { url: string; token: string; ifNoneMatch: string | null; accept: string }[];
let errorLog: ReturnType<typeof vi.spyOn>;

/**
 * The blob SHA the fake gives a file, derived from its text so it changes when the text does.
 * @param text - The file's text.
 * @returns A made-up blob SHA.
 */
const blobSha = (text: string) => {
  let hash = 0;
  for (const char of text) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return sha(hash + 1000);
};

/**
 * Answers the GitHub endpoints the reader calls, according to {@link github}.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake response.
 */
const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  const headers = new Headers(init?.headers);
  const token = (headers.get("authorization") ?? "").replace("Bearer ", "");
  calls.push({
    url,
    token,
    ifNoneMatch: headers.get("if-none-match"),
    accept: headers.get("accept") ?? "",
  });
  if (github.failWith) {
    return new Response(null, { status: github.failWith });
  }
  if (github.rateLimited) {
    return new Response(null, { status: 403, headers: { "x-ratelimit-remaining": "0" } });
  }
  if (!github.allowed.has(token)) {
    return new Response(null, { status: 404 });
  }
  if (url === `${BASE}/commits/HEAD`) {
    const etag = `"${github.head}"`;
    if (headers.get("if-none-match") === etag) {
      return new Response(null, { status: 304 });
    }
    return new Response(github.headBody ?? github.head, { headers: { etag } });
  }
  if (url === `${BASE}/git/trees/${github.head}?recursive=1`) {
    return Response.json({
      sha: github.head,
      truncated: github.truncated,
      tree: github.files.map((file) => ({
        path: file.path,
        mode: file.mode ?? "100644",
        type: file.type ?? "blob",
        sha: blobSha(file.text),
        size: Buffer.byteLength(file.text),
      })),
    });
  }
  const blob = url.match(/\/git\/blobs\/([0-9a-f]+)$/)?.[1];
  const file = github.files.find((candidate) => blobSha(candidate.text) === blob);
  if (url.startsWith(`${BASE}/git/blobs/`) && file) {
    return new Response(file.text);
  }
  return new Response(null, { status: 404 });
};

/**
 * The calls made to one kind of endpoint.
 * @param part - A piece of the URL, such as `/git/blobs/`.
 * @returns The matching calls.
 */
const callsTo = (part: string) => calls.filter((call) => call.url.includes(part));

/**
 * Picks a file from a snapshot's list.
 * @param entries - The snapshot's files.
 * @param index - Which one.
 * @returns The file.
 */
const at = (entries: readonly TreeEntry[], index: number): TreeEntry => {
  const entry = entries[index];
  if (!entry) {
    throw new Error(`There is no file at ${index}.`);
  }
  return entry;
};

/**
 * Runs something that is expected to fail and returns what it threw.
 * @param run - The call to make.
 * @returns The error.
 */
const failure = async (run: () => Promise<unknown>) => {
  try {
    await run();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the call to fail.");
};

beforeEach(() => {
  github = {
    head: sha(1),
    files: [
      { path: "plans/a.md", text: "# Plan A\n" },
      { path: "plans/b.md", text: "# Plan B\n" },
      { path: "docs/c.md", text: "# Doc C\n" },
    ],
    truncated: false,
    allowed: new Set([TOKEN]),
  };
  calls = [];
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  // No log line may ever contain a token or the repository's name.
  for (const args of errorLog.mock.calls) {
    expect(args.join(" ")).not.toMatch(/ghu_|example-owner|example-plans/);
  }
  vi.restoreAllMocks();
});

describe("reading the repository", () => {
  it("reads the head, the tree and a file, all with the user's token and no stored copy", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const snapshot = await reader.openSnapshot(TOKEN);

    expect(snapshot.sha).toBe(sha(1));
    expect(snapshot.entries.map((entry) => entry.path)).toEqual([
      "plans/a.md",
      "plans/b.md",
      "docs/c.md",
    ]);
    expect(await snapshot.readText(at(snapshot.entries, 0))).toBe("# Plan A\n");

    expect(calls.map((call) => call.token)).toEqual([TOKEN, TOKEN, TOKEN]);
    expect(calls[0]).toMatchObject({ accept: "application/vnd.github.sha", ifNoneMatch: null });
    expect(calls[2]?.accept).toBe("application/vnd.github.raw+json");
  });

  it("keeps only regular files, so links and submodules are not content", async () => {
    github.files.push(
      { path: "link.md", text: "target", mode: "120000" },
      { path: "sub", text: "x", mode: "160000", type: "commit" },
      { path: "docs", text: "x", mode: "040000", type: "tree" },
      { path: "run.sh", text: "#!/bin/sh\n", mode: "100755" },
    );
    const snapshot = await createReader({ repo: REPO, fetchImpl: fakeFetch }).openSnapshot(TOKEN);

    expect(snapshot.entries.map((entry) => entry.path)).toEqual([
      "plans/a.md",
      "plans/b.md",
      "docs/c.md",
      "run.sh",
    ]);
  });
});

describe("caching", () => {
  it("asks whether the head changed and, when it has not, fetches nothing else", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const first = await reader.openSnapshot(TOKEN);
    await Promise.all(first.entries.map((entry) => first.readText(entry)));
    calls = [];

    const second = await reader.openSnapshot(TOKEN);
    const texts = await Promise.all(second.entries.map((entry) => second.readText(entry)));

    expect(texts).toEqual(["# Plan A\n", "# Plan B\n", "# Doc C\n"]);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.ifNoneMatch).toBe(`"${sha(1)}"`);
  });

  it("shows a pushed change on the next request and fetches only the file that changed", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const first = await reader.openSnapshot(TOKEN);
    await Promise.all(first.entries.map((entry) => first.readText(entry)));
    calls = [];

    github.head = sha(2);
    github.files[1] = { path: "plans/b.md", text: "# Plan B, revised\n" };
    const second = await reader.openSnapshot(TOKEN);
    const texts = await Promise.all(second.entries.map((entry) => second.readText(entry)));

    expect(second.sha).toBe(sha(2));
    expect(texts).toEqual(["# Plan A\n", "# Plan B, revised\n", "# Doc C\n"]);
    expect(callsTo("/commits/HEAD")).toHaveLength(1);
    expect(callsTo("/git/trees/")).toHaveLength(1);
    expect(callsTo("/git/blobs/")).toHaveLength(1);
  });

  it("fetches a file once when several requests ask for it at the same moment", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const [one, two] = await Promise.all([reader.openSnapshot(TOKEN), reader.openSnapshot(TOKEN)]);
    const texts = await Promise.all([
      one.readText(at(one.entries, 0)),
      two.readText(at(two.entries, 0)),
      one.readText(at(one.entries, 0)),
    ]);

    expect(new Set(texts).size).toBe(1);
    expect(callsTo("/git/blobs/")).toHaveLength(1);
    expect(callsTo("/git/trees/")).toHaveLength(1);
  });

  it("drops the least recently used files when memory is full", async () => {
    // Each file is 9 or 10 bytes, so a limit of 20 holds two of the three.
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch, maxCacheBytes: 20 });
    const snapshot = await reader.openSnapshot(TOKEN);
    const a = at(snapshot.entries, 0);
    const b = at(snapshot.entries, 1);
    const c = at(snapshot.entries, 2);
    await snapshot.readText(a);
    await snapshot.readText(b);
    await snapshot.readText(a);
    await snapshot.readText(c);
    calls = [];

    await snapshot.readText(a);
    await snapshot.readText(c);
    expect(callsTo("/git/blobs/")).toHaveLength(0);

    await snapshot.readText(b);
    expect(callsTo("/git/blobs/")).toHaveLength(1);
  });

  it("never lets cached content past a user whose access has gone", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const snapshot = await reader.openSnapshot(TOKEN);
    await snapshot.readText(at(snapshot.entries, 0));
    github.allowed = new Set([OTHER_TOKEN]);

    const error = await failure(() => reader.openSnapshot(TOKEN));

    expect(isGitHubError(error) && error.kind).toBe("not-found");
    expect(callsTo("/git/blobs/")).toHaveLength(1);
  });

  it("checks access with each user's own token, whoever filled the cache", async () => {
    github.allowed = new Set([TOKEN, OTHER_TOKEN]);
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    await reader.openSnapshot(TOKEN);
    calls = [];
    await reader.openSnapshot(OTHER_TOKEN);

    expect(calls).toHaveLength(1);
    expect(calls[0]?.token).toBe(OTHER_TOKEN);
  });
});

describe("failures", () => {
  it.each<[string, Partial<FakeGitHub>, GitHubErrorKind]>([
    ["GitHub rejecting the token", { failWith: 401 }, "unauthorized"],
    ["a repository that is not there or not visible", { failWith: 404 }, "not-found"],
    ["a refusal that is not a rate limit", { failWith: 403 }, "forbidden"],
    ["too many requests", { failWith: 429 }, "rate-limited"],
    ["a used-up rate limit", { rateLimited: true }, "rate-limited"],
    ["a server error", { failWith: 502 }, "unavailable"],
    ["a reply that is not a commit SHA", { headBody: "<html>nope</html>" }, "invalid"],
    ["a truncated tree", { truncated: true }, "invalid"],
  ])("reports %s as %s", async (_, change, kind) => {
    Object.assign(github, change);
    const error = await failure(() =>
      createReader({ repo: REPO, fetchImpl: fakeFetch }).openSnapshot(TOKEN),
    );

    expect(isGitHubError(error) && error.kind).toBe(kind);
    expect(String((error as Error).message)).not.toMatch(/ghu_|example-/);
  });

  it("reports a network failure as unavailable, without leaking what failed", async () => {
    /**
     * Fails the way a network that is down does, with details a log must never repeat.
     * @throws {Error} Always.
     */
    const down = async (): Promise<Response> => {
      throw new Error("connect ECONNREFUSED example-owner ghu_madeUpUserToken");
    };
    const error = await failure(() =>
      createReader({ repo: REPO, fetchImpl: down }).openSnapshot(TOKEN),
    );

    expect(isGitHubError(error) && error.kind).toBe("unavailable");
    expect((error as Error).message).not.toMatch(/ghu_|example-|ECONNREFUSED/);
  });

  it("refuses a file that is too large, before and after fetching it", async () => {
    github.files.push({ path: "big.md", text: "x".repeat(200) });
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch, maxBlobBytes: 100 });
    const snapshot = await reader.openSnapshot(TOKEN);
    const big = snapshot.entries.find((entry) => entry.path === "big.md");

    const error = await failure(() => snapshot.readText(big!));
    expect(isGitHubError(error) && error.kind).toBe("invalid");
    expect(callsTo("/git/blobs/")).toHaveLength(0);

    // A tree that understates a file's size is caught when the text arrives.
    const liar = { ...big!, size: 10 };
    const late = await failure(() => snapshot.readText(liar));
    expect(isGitHubError(late) && late.kind).toBe("invalid");
  });

  it("refuses an entry whose SHA is not a SHA, so it cannot change the request path", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const snapshot = await reader.openSnapshot(TOKEN);

    const error = await failure(() =>
      snapshot.readText({ path: "x.md", sha: "../../user", size: 1 }),
    );

    expect(isGitHubError(error) && error.kind).toBe("invalid");
    expect(callsTo("/git/blobs/")).toHaveLength(0);
  });

  it("does not remember a failure, so the next request tries again", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    github.failWith = 502;
    await failure(() => reader.openSnapshot(TOKEN));
    github.failWith = undefined;

    const snapshot = await reader.openSnapshot(TOKEN);

    expect(snapshot.entries).toHaveLength(3);
  });
});

describe("getRepoConfig", () => {
  it("reads the owner and the name", () => {
    expect(
      getRepoConfig({ PLANS_REPO_OWNER: " example-owner ", PLANS_REPO_NAME: "example.plans_1" }),
    ).toEqual({ owner: "example-owner", name: "example.plans_1" });
  });

  it.each([
    [{ PLANS_REPO_NAME: "x" }, "PLANS_REPO_OWNER is not set."],
    [{ PLANS_REPO_OWNER: "x" }, "PLANS_REPO_NAME is not set."],
    [{ PLANS_REPO_OWNER: "a/b", PLANS_REPO_NAME: "x" }, /PLANS_REPO_OWNER is not a valid/],
    [{ PLANS_REPO_OWNER: "-a", PLANS_REPO_NAME: "x" }, /PLANS_REPO_OWNER is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: ".." }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x/../y" }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x y" }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x?y=1" }, /PLANS_REPO_NAME is not a valid/],
  ])("refuses %j", (env, message) => {
    expect(() => getRepoConfig(env)).toThrow(message);
  });

  it("names the variable but never repeats a bad value", () => {
    expect(() => getRepoConfig({ PLANS_REPO_OWNER: "bad owner!", PLANS_REPO_NAME: "x" })).toThrow(
      /^PLANS_REPO_OWNER is not a valid GitHub account name\.$/,
    );
  });
});
