/**
 * @file Tests for asking GitHub about pull requests and issues, with a made-up `fetch`: each state,
 * what is left out, how it fails, and that nothing secret or unlisted is sent or logged.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Reference } from "@/lib/markdown/references";

import { MAX_REFERENCES, fetchReferenceDetails, LOOKUP_TIMEOUT_MS } from "./reference-details";

const REPO = "example-owner/example-repo";
const TOKEN = "made-up-token-value";

/**
 * Builds a reference.
 * @param number - Its number.
 * @param repo - Its repository.
 * @returns The reference.
 */
const ref = (number: number, repo = REPO): Reference => ({ repo, number });

/**
 * Makes a `fetch` that answers with some JSON.
 * @param body - The answer's body.
 * @param status - The answer's HTTP status.
 * @returns The mock.
 */
const answering = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

/**
 * Reads what a call sent.
 * @param mock - The `fetch` mock.
 * @returns The request's body, parsed, and its options.
 */
const sent = (mock: ReturnType<typeof answering>) => {
  const [, init] = mock.mock.calls[0] as unknown as [string, RequestInit];
  return { init, body: JSON.parse(String(init.body)) as { query: string; variables: object } };
};

let logged: string[];

beforeEach(() => {
  logged = [];
  vi.spyOn(console, "error").mockImplementation((line: string) => {
    logged.push(line);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchReferenceDetails", () => {
  it("reads a pull request in each state and an issue closed either way", async () => {
    const fetchImpl = answering({
      data: {
        r0: {
          issueOrPullRequest: {
            __typename: "PullRequest",
            title: "A",
            state: "OPEN",
            isDraft: false,
            merged: false,
          },
        },
        r1: {
          issueOrPullRequest: {
            __typename: "PullRequest",
            title: "B",
            state: "OPEN",
            isDraft: true,
            merged: false,
          },
        },
        r2: {
          issueOrPullRequest: {
            __typename: "PullRequest",
            title: "C",
            state: "MERGED",
            isDraft: false,
            merged: true,
          },
        },
        r3: {
          issueOrPullRequest: {
            __typename: "PullRequest",
            title: "D",
            state: "CLOSED",
            isDraft: false,
            merged: false,
          },
        },
        r4: {
          issueOrPullRequest: { __typename: "Issue", title: "E", state: "OPEN", stateReason: null },
        },
        r5: {
          issueOrPullRequest: {
            __typename: "Issue",
            title: "F",
            state: "CLOSED",
            stateReason: "COMPLETED",
          },
        },
        r6: {
          issueOrPullRequest: {
            __typename: "Issue",
            title: "G",
            state: "CLOSED",
            stateReason: "NOT_PLANNED",
          },
        },
      },
    });

    const details = await fetchReferenceDetails(
      [1, 2, 3, 4, 5, 6, 7].map((n) => ref(n)),
      TOKEN,
      fetchImpl,
    );

    expect([...details.entries()]).toEqual([
      [`${REPO}#1`, { title: "A", state: "open" }],
      [`${REPO}#2`, { title: "B", state: "draft" }],
      [`${REPO}#3`, { title: "C", state: "merged" }],
      [`${REPO}#4`, { title: "D", state: "closed" }],
      [`${REPO}#5`, { title: "E", state: "open" }],
      [`${REPO}#6`, { title: "F", state: "closed" }],
      [`${REPO}#7`, { title: "G", state: "not-planned" }],
    ]);
  });

  it("leaves out what the token cannot see and keeps the rest", async () => {
    const fetchImpl = answering({
      data: {
        r0: null,
        r1: { issueOrPullRequest: null },
        r2: { issueOrPullRequest: { __typename: "Issue", title: "Seen", state: "OPEN" } },
      },
      errors: [{ type: "NOT_FOUND", path: ["r0"], message: "Could not resolve to a Repository." }],
    });

    const details = await fetchReferenceDetails([ref(1), ref(2), ref(3)], TOKEN, fetchImpl);

    expect([...details.keys()]).toEqual([`${REPO}#3`]);
    expect(logged).toEqual([]);
  });

  it("asks about any repository a document names, once each however its name is cased, and nothing when there is none", async () => {
    const fetchImpl = answering({
      data: {
        r0: { issueOrPullRequest: { __typename: "Issue", title: "T", state: "OPEN" } },
        r1: null,
      },
    });

    const details = await fetchReferenceDetails(
      [ref(2, "other-owner/other-repo"), ref(2, "OTHER-OWNER/other-repo"), ref(1)],
      TOKEN,
      fetchImpl,
    );

    expect(sent(fetchImpl).body.variables).toEqual({
      o0: "other-owner",
      n0: "other-repo",
      i0: 2,
      o1: "example-owner",
      n1: "example-repo",
      i1: 1,
    });
    expect([...details.keys()]).toEqual(["other-owner/other-repo#2"]);

    const none = answering({});
    expect((await fetchReferenceDetails([], TOKEN, none)).size).toBe(0);
    expect(none).not.toHaveBeenCalled();
  });

  it("asks about each reference once and at most 50 in all", async () => {
    const many = Array.from({ length: 60 }, (_, index) => ref(index + 1));
    const fetchImpl = answering({ data: {} });

    await fetchReferenceDetails([...many, ref(1)], TOKEN, fetchImpl);

    const { variables } = sent(fetchImpl).body as { variables: Record<string, number> };
    expect(Object.keys(variables).filter((key) => key.startsWith("i"))).toHaveLength(
      MAX_REFERENCES,
    );
    expect(variables.i49).toBe(50);
  });

  it("sends the token only as a bearer header, and values only as variables", async () => {
    const fetchImpl = answering({ data: {} });

    await fetchReferenceDetails([ref(7, 'a/b"}) { x')], TOKEN, fetchImpl);

    const { init, body } = sent(fetchImpl);
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${TOKEN}`);
    expect(init.cache).toBe("no-store");
    expect(JSON.stringify(body)).not.toContain(TOKEN);
    expect(body.query).not.toContain("a/b");
    expect(body.query).not.toContain("7)");
  });

  it("gives up after three seconds", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const fetchImpl = vi.fn(async () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });

    const details = await fetchReferenceDetails(
      [ref(1)],
      TOKEN,
      fetchImpl as unknown as typeof fetch,
    );

    expect(timeout).toHaveBeenCalledWith(LOOKUP_TIMEOUT_MS);
    expect(details.size).toBe(0);
    expect(logged).toEqual(["Lookup: asking GitHub for details failed (timeout)."]);
  });

  it.each([
    ["an HTTP error", () => answering({ message: "Bad credentials" }, 401), "401"],
    [
      "a failure of the whole request",
      () => answering({ errors: [{ message: "Something broke" }] }),
      undefined,
    ],
    [
      "an answer that is not JSON",
      () => vi.fn(async () => new Response("<html>", { status: 200 })),
      "invalid",
    ],
    [
      "a network failure",
      () => vi.fn(async () => Promise.reject(new TypeError("fetch failed"))),
      "network",
    ],
  ])("returns nothing and logs one line without secrets for %s", async (_name, make, detail) => {
    const details = await fetchReferenceDetails([ref(1)], TOKEN, make() as unknown as typeof fetch);

    expect(details.size).toBe(0);
    expect(logged).toHaveLength(1);
    expect(logged[0]).toMatch(/^Lookup: .* failed( \(.+\))?\.$/);
    if (detail) {
      expect(logged[0]).toContain(detail);
    }
    expect(logged[0]).not.toContain(TOKEN);
    expect(logged[0]).not.toContain("example");
  });

  it("treats everything in the answer as untrusted: it cuts a long title and ignores odd shapes", async () => {
    const fetchImpl = answering({
      data: {
        r0: { issueOrPullRequest: { __typename: "Issue", title: "x".repeat(500), state: "OPEN" } },
        r1: { issueOrPullRequest: { __typename: "Issue", title: 42, state: "OPEN" } },
        r2: { issueOrPullRequest: { __typename: "Issue", title: "No state", state: "WEIRD" } },
        r3: { issueOrPullRequest: { __typename: "Other", title: "Unknown type", state: "OPEN" } },
        r4: { issueOrPullRequest: { __typename: "Issue", title: "   ", state: "OPEN" } },
        r5: "text",
      },
    });

    const details = await fetchReferenceDetails(
      [1, 2, 3, 4, 5, 6].map((n) => ref(n)),
      TOKEN,
      fetchImpl,
    );

    expect([...details.keys()]).toEqual([`${REPO}#1`]);
    expect(details.get(`${REPO}#1`)?.title).toHaveLength(300);
  });
});
