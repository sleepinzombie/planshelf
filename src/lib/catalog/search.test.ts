/**
 * @file Tests for searching the plans and docs: reading a query, matching every word, ranking,
 * snippets, and the limits on a hostile query. The files are made up.
 */

import { describe, expect, it, vi } from "vitest";

import type { Snapshot } from "@/lib/github/reader/types";

import { readEntry, type Entry } from "./entries";
import {
  MAX_QUERY_LENGTH,
  MAX_RESULTS,
  MAX_TERMS,
  parseQuery,
  searchEntries,
  type Segment,
} from "./search";

/** Made-up files, by path, with their full text. */
const FILES: Record<string, string> = {
  "plans/alpha/2026-01-01-deploy.md":
    "---\ntitle: Deploy the service\nstatus: active\n---\n\nWe will deploy to Cloud Run first.\n",
  "plans/alpha/2026-01-02-other.md":
    "---\ntitle: Something else\nstatus: draft\n---\n\nThe deploy script is described elsewhere.\n\n" +
    `${"filler words. ".repeat(40)}Cloud Run is mentioned late in the text.\n`,
  "docs/alpha/notes.md":
    "---\ntitle: Notes\nstatus: current\nkind: reference\n---\n\nNothing to see, except naïve café text.\n",
  "docs/beta/regex.md": "---\ntitle: Regex\nstatus: current\n---\n\nUse a.*b and (x|y) and [z].\n",
  "docs/alpha/described.md":
    "---\ntitle: Described\nsummary: Covers the zebra migration.\nstatus: current\n---\n\nNothing else here.\n",
  "README.md": "# The repository\n\nDeploy everything here.\n",
};

/**
 * Builds the entries and a snapshot for the made-up files.
 * @returns The entries, the snapshot and a spy on its reads.
 */
const setup = () => {
  const entries = Object.entries(FILES).flatMap(([path, text]) => readEntry(path, text) ?? []);
  const readText = vi.fn(async (file: { path: string }) => FILES[file.path] ?? "");
  const snapshot = {
    sha: "c".repeat(40),
    entries: Object.keys(FILES).map((path) => ({ path, sha: path, size: 1 })),
    readText,
  } as unknown as Snapshot;
  return { entries: entries as Entry[], snapshot, readText };
};

/**
 * Joins segments back into text.
 * @param segments - Pieces of text.
 * @returns The text.
 */
const textOf = (segments: readonly Segment[]): string => segments.map((s) => s.text).join("");

/**
 * Lists the pieces that were marked.
 * @param segments - Pieces of text.
 * @returns The text of each marked piece.
 */
const hits = (segments: readonly Segment[]): string[] =>
  segments.filter((s) => s.hit).map((s) => s.text);

/**
 * Searches the made-up files.
 * @param query - The query as typed.
 * @returns The paths found, in order.
 */
const find = async (query: string): Promise<string[]> => {
  const { entries, snapshot } = setup();
  return (await searchEntries(snapshot, entries, parseQuery(query))).map((r) => r.entry.path);
};

describe("parseQuery", () => {
  it("splits on white space, ignores case and repeats, and puts the longest word first", () => {
    expect(parseQuery("  Run   CLOUD run\tdeploy ")).toEqual(["deploy", "cloud", "run"]);
  });

  it("is empty when there is no word", () => {
    expect(parseQuery("   ")).toEqual([]);
    expect(parseQuery("")).toEqual([]);
  });

  it("cuts a long query and keeps only a few words", () => {
    const long = parseQuery("a".repeat(MAX_QUERY_LENGTH * 3));
    const many = parseQuery(Array.from({ length: 50 }, (_, i) => `w${i}`).join(" "));

    expect(long).toEqual(["a".repeat(MAX_QUERY_LENGTH)]);
    expect(many).toHaveLength(MAX_TERMS);
  });
});

describe("searchEntries", () => {
  it("finds a word in the text and in the title, ignoring case", async () => {
    expect(await find("CLOUD")).toEqual([
      "plans/alpha/2026-01-01-deploy.md",
      "plans/alpha/2026-01-02-other.md",
    ]);
    expect(await find("something")).toEqual(["plans/alpha/2026-01-02-other.md"]);
  });

  it("needs every word, in any order", async () => {
    expect(await find("run cloud deploy")).toEqual([
      "plans/alpha/2026-01-01-deploy.md",
      "plans/alpha/2026-01-02-other.md",
    ]);
    expect(await find("deploy nonexistent")).toEqual([]);
  });

  it("finds a word in the path", async () => {
    expect(await find("beta")).toEqual(["docs/beta/regex.md"]);
  });

  it("ranks a title match above a match only in the text", async () => {
    expect(await find("deploy")).toEqual([
      "plans/alpha/2026-01-01-deploy.md",
      "plans/alpha/2026-01-02-other.md",
    ]);
  });

  it("does not search the front matter or files that are not plans or docs", async () => {
    expect(await find("kind")).toEqual([]);
    expect(await find("repository")).toEqual([]);
  });

  it("treats the query as plain text, never as an expression", async () => {
    expect(await find("a.*b")).toEqual(["docs/beta/regex.md"]);
    expect(await find("(x|y)")).toEqual(["docs/beta/regex.md"]);
    expect(await find("[z]")).toEqual(["docs/beta/regex.md"]);
    expect(await find(".*")).toEqual(["docs/beta/regex.md"]);
    expect(await find("\\")).toEqual([]);
    expect(await find("(")).toEqual(["docs/beta/regex.md"]);
  });

  it("matches text with accents as written, and does not guess", async () => {
    expect(await find("café")).toEqual(["docs/alpha/notes.md"]);
    expect(await find("cafe")).toEqual([]);
  });

  it("finds a word that is only in the summary, and shows the summary for a result with no match in the text", async () => {
    const { entries, snapshot } = setup();

    const results = await searchEntries(snapshot, entries, parseQuery("zebra"));

    expect(results.map((r) => r.entry.path)).toEqual(["docs/alpha/described.md"]);
    expect(textOf(results[0]!.snippet!)).toBe("Covers the zebra migration.");
    expect(hits(results[0]!.snippet!)).toEqual(["zebra"]);
  });

  it("marks the words in the title and in a snippet around the first match", async () => {
    const { entries, snapshot } = setup();
    const [first, second] = await searchEntries(snapshot, entries, parseQuery("deploy"));

    expect(hits(first!.title)).toEqual(["Deploy"]);
    expect(textOf(first!.title)).toBe("Deploy the service");
    expect(hits(first!.snippet!)).toEqual(["deploy"]);
    expect(textOf(first!.snippet!)).toContain("We will deploy to Cloud Run first.");
    expect(hits(second!.snippet!)).toEqual(["deploy"]);
  });

  it("starts a snippet with an ellipsis when it begins in the middle of the text", async () => {
    const { entries, snapshot } = setup();
    const results = await searchEntries(snapshot, entries, parseQuery("late"));

    expect(textOf(results[0]!.snippet!).startsWith("…")).toBe(true);
    expect(textOf(results[0]!.snippet!)).toContain("mentioned late in the text");
  });

  it("has no snippet when only the title or path matched", async () => {
    const { entries, snapshot } = setup();
    const [result] = await searchEntries(snapshot, entries, parseQuery("beta"));

    expect(result!.snippet).toBeNull();
  });

  it("returns nothing for no words, and reads nothing", async () => {
    const { entries, snapshot, readText } = setup();

    expect(await searchEntries(snapshot, entries, [])).toEqual([]);
    expect(readText).not.toHaveBeenCalled();
  });

  it("returns at most the limit", async () => {
    const paths = Array.from({ length: MAX_RESULTS + 10 }, (_, i) => `plans/p/${i}.md`);
    const text = "---\ntitle: T\n---\nneedle";
    const entries = paths.flatMap((path) => readEntry(path, text) ?? []);
    const snapshot = {
      sha: "c".repeat(40),
      entries: paths.map((path) => ({ path, sha: path, size: 1 })),
      readText: vi.fn().mockResolvedValue(text),
    } as unknown as Snapshot;

    expect(await searchEntries(snapshot, entries, ["needle"])).toHaveLength(MAX_RESULTS);
  });
});
