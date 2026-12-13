/**
 * @file Tests for the route behind the command palette: what it answers for a query, that it cuts
 * the answer short, and what it does when the repository cannot be read. The repository is made up.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { readEntry, type Entry } from "@/lib/catalog/entries";
import type { SearchResult } from "@/lib/catalog/search";

const mocks = vi.hoisted(() => ({ loadRepository: vi.fn(), searchEntries: vi.fn() }));

vi.mock("@/lib/catalog/load", () => ({ loadRepository: mocks.loadRepository }));
vi.mock("@/lib/catalog/search", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/catalog/search")>()),
  searchEntries: mocks.searchEntries,
}));

import { GET } from "./route";

/**
 * Builds an entry.
 * @param n - A number that makes it different from the others.
 * @param status - Its status.
 * @returns The entry.
 */
const entry = (n: number, status = "active"): Entry =>
  readEntry(
    `plans/alpha/2026-01-${String(n).padStart(2, "0")}-p.md`,
    `---\ntitle: Plan ${n}\nstatus: ${status}\ncreated: 2026-01-01\n---\n`,
  )!;

/**
 * Wraps an entry as a search result.
 * @param e - The entry.
 * @returns The result, with a snippet whose second piece matched.
 */
const result = (e: Entry): SearchResult => ({
  entry: e,
  title: [{ text: e.title, hit: false }],
  snippet: [
    { text: "before ", hit: false },
    { text: "retry", hit: true },
  ],
  score: 1,
});

/**
 * Asks the route.
 * @param query - The raw query string after `?`.
 * @returns The response.
 */
const get = (query: string) => GET(new Request(`https://planshelf.example/api/search?${query}`));

beforeEach(() => {
  mocks.loadRepository.mockReset();
  mocks.searchEntries.mockReset();
  mocks.loadRepository.mockResolvedValue({
    status: "ok",
    snapshot: {},
    catalog: { entries: [] },
  });
});

describe("GET /api/search", () => {
  it("answers with the entries that matched, as what the palette shows, and never stores it", async () => {
    mocks.searchEntries.mockResolvedValue([result(entry(1)), result(entry(2, "wip"))]);
    const response = await get("q=retry");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(body.total).toBe(2);
    expect(body.results[0]).toEqual({
      title: "Plan 1",
      project: "alpha",
      type: "plan",
      status: "active",
      known: true,
      href: "/view/plans/alpha/2026-01-01-p.md",
      snippet: "before retry",
    });
    expect(body.results[1].known).toBe(false);
    expect(mocks.searchEntries).toHaveBeenCalledWith(expect.anything(), [], ["retry"]);
  });

  it("lists at most eight entries and says how many matched", async () => {
    mocks.searchEntries.mockResolvedValue(
      Array.from({ length: 12 }, (_, n) => result(entry(n + 1))),
    );
    const body = await (await get("q=plan")).json();

    expect(body.results).toHaveLength(8);
    expect(body.total).toBe(12);
  });

  it("reads nothing for a query with no word in it", async () => {
    const body = await (await get("q=%20%20")).json();

    expect(body).toEqual({ results: [], total: 0 });
    expect(mocks.loadRepository).not.toHaveBeenCalled();
  });

  it("cuts a long query, and treats its words as plain text", async () => {
    mocks.searchEntries.mockResolvedValue([]);
    await get(`q=${"a".repeat(500)}`);
    await get(`q=${encodeURIComponent("(.*)+")}`);

    expect(mocks.searchEntries.mock.calls[0]?.[2]).toEqual(["a".repeat(100)]);
    expect(mocks.searchEntries.mock.calls[1]?.[2]).toEqual(["(.*)+"]);
  });

  it("tells whose problem a failure is, and says nothing about the repository", async () => {
    mocks.loadRepository.mockResolvedValue({ status: "error", kind: "rate-limited" });
    const limited = await get("q=retry");
    mocks.loadRepository.mockResolvedValue({
      status: "ok",
      snapshot: {},
      catalog: { entries: [] },
    });
    mocks.searchEntries.mockRejectedValue(
      Object.assign(new Error("details"), { name: "GitHubError", kind: "unavailable" }),
    );
    const down = await get("q=retry");

    expect(limited.status).toBe(429);
    expect(down.status).toBe(502);
    expect(await down.text()).not.toContain("details");
  });
});
