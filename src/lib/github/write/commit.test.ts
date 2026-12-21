/**
 * @file Tests for making a commit, against a fake GitHub that records every call. They check what
 * is sent and where, which repository it goes to, that nothing is written when the branch has
 * moved, and how each kind of failure is reported without anything secret in the log.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BASE, REPO } from "@/test/github";

import { createWriter } from "./commit";
import { isWriteError, type WriteErrorKind } from "./errors";
import type { CommitRequest } from "./request";

const TOKEN = "ghu_madeUpUserToken";
const AUTHOR = { name: "Example Person", email: "person@example.com" };
const HEAD = "a".repeat(40);
const TREE = "b".repeat(40);
const NEW_TREE = "c".repeat(40);
const NEW_COMMIT = "d".repeat(40);
const NOW = new Date("2026-01-02T03:04:05.000Z");

const request: CommitRequest = {
  baseSha: HEAD,
  message: "Update a plan",
  files: [
    { path: "plans/example-project/2026-01-01-example.md", text: "# Example\n" },
    { path: "INDEX.md", text: "# Index\n" },
  ],
};

type Call = { method: string; url: string; token: string; body: unknown };

let calls: Call[];
// Replaces the answer to one call, by "METHOD path below the repository".
let override: Record<string, () => Response>;
let errorLog: ReturnType<typeof vi.spyOn>;

/**
 * Answers the GitHub endpoints a commit uses.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake reply.
 */
const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  const method = init?.method ?? "GET";
  const headers = init?.headers as Record<string, string>;
  calls.push({
    method,
    url,
    token: headers.Authorization ?? "",
    body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
  });
  const key = `${method} ${url.slice(BASE.length)}`;
  const replaced = override[key];
  if (replaced) {
    return replaced();
  }
  switch (key) {
    case "GET ":
      return Response.json({ default_branch: "main" });
    case "GET /git/ref/heads/main":
      return Response.json({ object: { sha: HEAD } });
    case `GET /git/commits/${HEAD}`:
      return Response.json({ tree: { sha: TREE } });
    case "POST /git/trees":
      return Response.json({ sha: NEW_TREE });
    case "POST /git/commits":
      return Response.json({ sha: NEW_COMMIT });
    case "PATCH /git/refs/heads/main":
      return Response.json({});
    default:
      return new Response("{}", { status: 500 });
  }
};

/**
 * Creates a writer for the made-up repository, on the fake GitHub.
 * @returns The writer.
 */
const writer = () =>
  createWriter({ repo: REPO, author: AUTHOR, fetchImpl: fakeFetch, now: fixedNow });

/**
 * Runs a commit that is expected to fail.
 * @param over - What differs from the base request.
 * @returns The error kind that was thrown.
 */
const failure = async (over: Partial<CommitRequest> = {}): Promise<WriteErrorKind> => {
  try {
    await writer().commit(TOKEN, { ...request, ...over });
  } catch (error) {
    if (isWriteError(error)) {
      return error.kind;
    }
    throw error;
  }
  throw new Error("The commit did not fail.");
};

/**
 * A `fetch` that cannot reach GitHub.
 * @returns A rejected promise.
 */
const failingFetch = (): Promise<Response> => Promise.reject(new TypeError("fetch failed"));

/**
 * Gives the moment the commit is made at.
 * @returns A fixed time.
 */
const fixedNow = (): Date => NOW;

/**
 * Makes a fake JSON reply.
 * @param body - The body.
 * @returns A function that makes the reply.
 */
const jsonAnswer = (body: unknown) => (): Response => Response.json(body);

/**
 * Makes a fake reply that is not JSON.
 * @param text - The body.
 * @returns A function that makes the reply.
 */
const textAnswer = (text: string) => (): Response => new Response(text);

/**
 * Makes a fake reply with a status.
 * @param code - The HTTP status.
 * @param headers - Reply headers.
 * @returns A function that makes the reply.
 */
const status =
  (code: number, headers: Record<string, string> = {}) =>
  () =>
    new Response("{}", { status: code, headers });

beforeEach(() => {
  calls = [];
  override = {};
  errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("commit", () => {
  it("makes one commit that holds every file and moves the branch to it", async () => {
    await expect(writer().commit(TOKEN, request)).resolves.toEqual({ sha: NEW_COMMIT });
    expect(calls.map((c) => `${c.method} ${c.url.slice(BASE.length)}`)).toEqual([
      "GET ",
      "GET /git/ref/heads/main",
      `GET /git/commits/${HEAD}`,
      "POST /git/trees",
      "POST /git/commits",
      "PATCH /git/refs/heads/main",
    ]);
  });

  it("builds the tree on the head's tree, with the text of each file in the request", async () => {
    await writer().commit(TOKEN, request);
    expect(calls[3]?.body).toEqual({
      base_tree: TREE,
      tree: [
        { path: request.files[0]?.path, mode: "100644", type: "blob", content: "# Example\n" },
        { path: "INDEX.md", mode: "100644", type: "blob", content: "# Index\n" },
      ],
    });
  });

  it("sets the same author and committer, a parent and the time, so no identity is filled in", async () => {
    await writer().commit(TOKEN, request);
    const person = { ...AUTHOR, date: "2026-01-02T03:04:05.000Z" };
    expect(calls[4]?.body).toEqual({
      message: "Update a plan",
      tree: NEW_TREE,
      parents: [HEAD],
      author: person,
      committer: person,
    });
  });

  it("moves the branch without force", async () => {
    await writer().commit(TOKEN, request);
    expect(calls[5]?.body).toEqual({ sha: NEW_COMMIT, force: false });
  });

  it("sends every call to the configured repository with the user's token and nowhere else", async () => {
    await writer().commit(TOKEN, request);
    for (const call of calls) {
      expect(call.url.startsWith(`${BASE}`)).toBe(true);
      expect(call.token).toBe(`Bearer ${TOKEN}`);
    }
  });
});

describe("a repository that is not valid", () => {
  it.each([
    [{ owner: "example-owner", name: "../other" }],
    [{ owner: "example-owner/other", name: "example-plans" }],
    [{ owner: "", name: "example-plans" }],
    [{ owner: "example-owner", name: ".." }],
  ])("is refused when the writer is created", (repo) => {
    expect(() => createWriter({ repo, author: AUTHOR, fetchImpl: fakeFetch })).toThrow(
      "not a valid one",
    );
  });
});

describe("a request that is not allowed", () => {
  it.each([
    [
      "a path outside the plans and docs",
      { files: [{ path: ".github/workflows/ci.yml", text: "x" }] },
    ],
    [
      "a path that climbs out of a folder",
      { files: [{ path: "plans/../.github/x.md", text: "x" }] },
    ],
    ["a base that is not a commit SHA", { baseSha: "main" }],
    ["an empty message", { message: "  " }],
  ])("is refused for %s, before anything is sent", async (_name, over) => {
    await expect(failure(over)).resolves.toBe("refused");
    expect(calls).toHaveLength(0);
  });
});

describe("when the branch moved", () => {
  it("refuses, and writes nothing, when the head is not the one the editor started from", async () => {
    await expect(failure({ baseSha: "e".repeat(40) })).resolves.toBe("conflict");
    expect(calls.map((c) => c.method)).toEqual(["GET", "GET"]);
  });

  it("reports a conflict when GitHub refuses to move the branch, because it moved after the check", async () => {
    override["PATCH /git/refs/heads/main"] = status(422);
    await expect(failure()).resolves.toBe("conflict");
  });
});

describe("failures", () => {
  it.each([
    ["an expired token", "GET ", status(401), "unauthorized"],
    ["a missing permission", "POST /git/trees", status(403), "forbidden"],
    ["a write that GitHub answers with a 404", "POST /git/commits", status(404), "forbidden"],
    ["a repository that is not found", "GET ", status(404), "not-found"],
    ["a used up rate limit", "GET ", status(429), "rate-limited"],
    [
      "a 403 with no calls left",
      "GET ",
      status(403, { "x-ratelimit-remaining": "0" }),
      "rate-limited",
    ],
    [
      "a secondary rate limit",
      "POST /git/trees",
      status(403, { "retry-after": "30" }),
      "rate-limited",
    ],
    ["a GitHub outage", "GET /git/ref/heads/main", status(503), "unavailable"],
    ["a refused tree", "POST /git/trees", status(422), "invalid"],
    ["an empty repository", "GET /git/ref/heads/main", status(409), "conflict"],
  ])("maps %s", async (_name, key, reply, kind) => {
    override[key as string] = reply as () => Response;
    await expect(failure()).resolves.toBe(kind);
  });

  it("reports a network failure or a timeout as unavailable", async () => {
    const down = createWriter({
      repo: REPO,
      author: AUTHOR,
      fetchImpl: failingFetch,
    });
    await expect(down.commit(TOKEN, request)).rejects.toMatchObject({ kind: "unavailable" });
  });

  it("refuses an answer that is not JSON, or that has no usable SHA", async () => {
    override["GET /git/ref/heads/main"] = textAnswer("not json");
    await expect(failure()).resolves.toBe("invalid");
    override["GET /git/ref/heads/main"] = jsonAnswer({ object: { sha: "nope" } });
    await expect(failure()).resolves.toBe("invalid");
    override["GET "] = jsonAnswer({ default_branch: "../../x" });
    await expect(failure()).resolves.toBe("invalid");
  });

  it("logs a fixed line and never the token, the repository, a path or the text", async () => {
    override["POST /git/trees"] = status(403);
    await failure();
    const logged = errorLog.mock.calls.flat().join("\n");
    expect(logged).toBe("Write: creating the tree failed (403).");
    for (const secret of [TOKEN, REPO.owner, REPO.name, "2026-01-01-example", "# Example"]) {
      expect(logged).not.toContain(secret);
    }
  });
});
