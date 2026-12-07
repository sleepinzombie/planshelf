/**
 * @file Tests for reading files as bytes, which images need, and for the two small helpers the
 * reader's caches are built from. The files are made up. What matters most is that bytes come
 * back exactly as they were, including ones that are not valid text.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createReader, isGitHubError } from "./client";
import { createFlights, createSizedCache } from "./lru";

const REPO = { owner: "example-owner", name: "example-plans" };
const BASE = "https://api.github.com/repos/example-owner/example-plans";
const HEAD = "a".repeat(40);
const PNG_SHA = "1".repeat(40);

// The start of a PNG file. 0x89 and 0xFF can never begin a UTF-8 character, so reading these
// bytes as text would replace them, and a picture would be damaged.
const BINARY = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0xfe, 0x00, 0x01,
]);

let blobCalls: { accept: string }[];
let blobBody: Uint8Array<ArrayBuffer>;
let errorLog: ReturnType<typeof vi.spyOn>;

/**
 * Answers the GitHub endpoints the reader calls, with one binary file in the tree.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake response.
 */
const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  if (url === `${BASE}/commits/HEAD`) {
    return new Response(HEAD, { headers: { etag: `"${HEAD}"` } });
  }
  if (url.startsWith(`${BASE}/git/trees/`)) {
    return Response.json({
      truncated: false,
      tree: [
        { path: "assets/a.png", mode: "100644", type: "blob", sha: PNG_SHA, size: BINARY.length },
      ],
    });
  }
  if (url === `${BASE}/git/blobs/${PNG_SHA}`) {
    blobCalls.push({ accept: new Headers(init?.headers).get("accept") ?? "" });
    return new Response(blobBody);
  }
  return new Response(null, { status: 404 });
};

beforeEach(() => {
  blobCalls = [];
  blobBody = BINARY;
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readBytes", () => {
  it("returns the bytes exactly as they are, including ones that are not valid text", async () => {
    const snapshot = await createReader({ repo: REPO, fetchImpl: fakeFetch }).openSnapshot("t");
    const file = snapshot.entries[0]!;
    const data = await snapshot.readBytes(file);

    expect([...data]).toEqual([...BINARY]);
    // Reading the same bytes as text is lossy, which is why images must not be read that way.
    expect([...new TextEncoder().encode(await snapshot.readText(file))]).not.toEqual([...BINARY]);
    expect(blobCalls[0]?.accept).toBe("application/vnd.github.raw+json");
  });

  it("fetches once, then serves from memory, and once for simultaneous readers", async () => {
    const reader = createReader({ repo: REPO, fetchImpl: fakeFetch });
    const snapshot = await reader.openSnapshot("t");
    const file = snapshot.entries[0]!;
    const [one, two] = await Promise.all([snapshot.readBytes(file), snapshot.readBytes(file)]);
    const three = await (await reader.openSnapshot("t")).readBytes(file);

    expect(one).toBe(two);
    expect(three).toBe(one);
    expect(blobCalls).toHaveLength(1);
  });

  it("refuses a file larger than the limit, before fetching it and after", async () => {
    const small = createReader({ repo: REPO, fetchImpl: fakeFetch, maxFileBytes: 8 });
    const snapshot = await small.openSnapshot("t");
    const refused = await snapshot.readBytes(snapshot.entries[0]!).catch((error) => error);

    expect(isGitHubError(refused) && refused.kind).toBe("invalid");
    expect(blobCalls).toHaveLength(0);

    // A tree that understates the size is caught when the bytes arrive.
    blobBody = new Uint8Array(100);
    const liar = createReader({ repo: REPO, fetchImpl: fakeFetch, maxFileBytes: 50 });
    const open = await liar.openSnapshot("t");
    const late = await open.readBytes({ ...open.entries[0]!, size: 10 }).catch((error) => error);

    expect(isGitHubError(late) && late.kind).toBe("invalid");
  });

  it("does not remember a failure, and keeps what it logs free of anything from the file", async () => {
    let fail = true;
    /**
     * Fails every file read with a server error until told to stop.
     * @param input - The requested URL.
     * @param init - The request options.
     * @returns The fake response.
     */
    const flaky: typeof fetch = async (input, init) =>
      fail && String(input).includes("/git/blobs/")
        ? new Response(null, { status: 502 })
        : fakeFetch(input, init);
    const snapshot = await createReader({ repo: REPO, fetchImpl: flaky }).openSnapshot("t");
    await snapshot.readBytes(snapshot.entries[0]!).catch(() => undefined);
    fail = false;

    expect([...(await snapshot.readBytes(snapshot.entries[0]!))]).toEqual([...BINARY]);
    expect(errorLog.mock.calls.flat().join(" ")).not.toMatch(/example-|assets\/a\.png/);
  });
});

describe("createSizedCache", () => {
  it("drops the least recently used values when it is full, and a read counts as use", () => {
    const cache = createSizedCache<string>(10, (value) => value.length);
    cache.set("a", "1234");
    cache.set("b", "1234");
    cache.get("a");
    cache.set("c", "1234");

    expect(cache.get("a")).toBe("1234");
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("c")).toBe("1234");
  });

  it("counts a replaced value once, and never stores one bigger than the whole cache", () => {
    const cache = createSizedCache<string>(10, (value) => value.length);
    cache.set("a", "123456");
    cache.set("a", "123456");
    cache.set("b", "1234");
    cache.set("huge", "x".repeat(11));

    expect(cache.get("a")).toBe("123456");
    expect(cache.get("b")).toBe("1234");
    expect(cache.get("huge")).toBeUndefined();
  });
});

describe("createFlights", () => {
  it("runs a call once for a key, and again after it has finished or failed", async () => {
    const flights = createFlights<number>();
    let runs = 0;
    /**
     * The slow call, which counts how many times it really runs.
     * @returns The number of runs so far.
     */
    const start = async () => {
      runs += 1;
      return runs;
    };

    expect(await Promise.all([flights.run("k", start), flights.run("k", start)])).toEqual([1, 1]);
    expect(await flights.run("k", start)).toBe(2);
    await expect(flights.run("k", () => Promise.reject(new Error("failed")))).rejects.toThrow(
      "failed",
    );
    expect(await flights.run("k", start)).toBe(3);
  });
});
