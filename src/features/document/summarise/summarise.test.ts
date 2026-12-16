/**
 * @file Tests for summarising a document in passes: how it is cut, that no request is larger than
 * the model allows, how it recovers when the count of tokens was too hopeful, how the passes end,
 * and that it can be stopped. The engine is a stand-in that enforces a limit like the real one.
 */

import { describe, expect, it, vi } from "vitest";

import { splitToFit, summariseSections, type Engine, type Progress } from "./summarise";

/**
 * Makes an engine that counts four characters to a token and refuses a request over its limit.
 * @param quota - The most tokens a request may hold.
 * @param shorten - Makes a summary from the text it is given.
 * @returns The engine and the texts it was asked to summarise.
 */
const fakeEngine = (
  quota: number,
  shorten: (text: string) => string = (text) => `S:${text.slice(0, 20)}`,
) => {
  const requests: string[] = [];
  const refused = { count: 0 };
  const engine: Engine = {
    quota,
    measure: vi.fn(async (text: string) => Math.ceil(text.length / 4)),
    summarize: vi.fn(async (text: string) => {
      if (Math.ceil(text.length / 4) > quota) {
        refused.count += 1;
        throw Object.assign(new Error("too large"), { name: "QuotaExceededError" });
      }
      requests.push(text);
      return shorten(text);
    }),
  };
  return { engine, requests, refused };
};

/**
 * Makes made-up sections of about the same size.
 * @param count - How many.
 * @param size - About how many characters each has.
 * @returns The sections.
 */
const sections = (count: number, size = 300) =>
  Array.from({ length: count }, (_, index) => ({
    title: `Part ${index}`,
    text: `${`word${index} `.repeat(Math.ceil(size / 6))}`.trim(),
  }));

describe("splitToFit", () => {
  it("leaves a text that fits alone", () => {
    expect(splitToFit("short", 10)).toEqual(["short"]);
  });

  it("packs whole sections together before it cuts inside one", () => {
    expect(splitToFit("aaa\n\nbbb\n\nccc\n\nddd", 8)).toEqual(["aaa\n\nbbb", "ccc\n\nddd"]);
  });

  it("cuts a section that is too long at its lines, then its sentences, then its words", () => {
    expect(splitToFit("aa\nbb\ncc", 5)).toEqual(["aa\nbb", "cc"]);
    expect(splitToFit("One. Two. Three.", 9)).toEqual(["One. Two", "Three."]);
    expect(splitToFit("aaaa bbbb cccc", 9)).toEqual(["aaaa bbbb", "cccc"]);
  });

  it("slices a text with no break at all, and loses no character", () => {
    const pieces = splitToFit("x".repeat(25), 10);

    expect(pieces.map((piece) => piece.length)).toEqual([10, 10, 5]);
    expect(pieces.join("")).toBe("x".repeat(25));
  });

  it("keeps every piece within the limit and every word in some piece", () => {
    const text = sections(12)
      .map((section) => `${section.title}\n${section.text}`)
      .join("\n\n");

    const pieces = splitToFit(text, 700);

    expect(pieces.every((piece) => piece.length <= 700)).toBe(true);
    expect(pieces.join(" ")).toContain("word11");
    expect(pieces.length).toBeGreaterThan(1);
  });
});

describe("summariseSections", () => {
  it("summarises a short document in one request, with its headings", async () => {
    const { engine, requests } = fakeEngine(1000);

    const summary = await summariseSections(
      [
        { title: "", text: "Intro text." },
        { title: "Plan", text: "Do the work." },
      ],
      engine,
    );

    expect(requests).toEqual(["Intro text.\n\nPlan\nDo the work."]);
    expect(summary).toBe("S:Intro text.\n\nPlan\nDo");
  });

  it("returns nothing, and asks the model nothing, for a document with no text", async () => {
    const { engine, requests } = fakeEngine(1000);

    expect(await summariseSections([], engine)).toBe("");
    expect(await summariseSections([{ title: "Only a heading", text: "  " }], engine)).toBe("");
    expect(requests).toEqual([]);
  });

  it("asks for nothing larger than the model allows, and ends with one request over the summaries", async () => {
    const { engine, requests } = fakeEngine(200);

    const summary = await summariseSections(sections(20), engine);

    expect(requests.length).toBeGreaterThan(3);
    expect(requests.every((text) => Math.ceil(text.length / 4) <= 200)).toBe(true);
    expect(requests.at(-1)).toContain("S:");
    expect(summary).toBe(`S:${requests.at(-1)?.slice(0, 20)}`);
  });

  it("reports progress after each request, ending with all of them done", async () => {
    const { engine, requests } = fakeEngine(200);
    const seen: Progress[] = [];

    await summariseSections(sections(20), engine, {
      onProgress: vi.fn((progress: Progress) => seen.push(progress)),
    });

    expect(seen).toHaveLength(requests.length);
    expect(seen.map((progress) => progress.done)).toEqual(seen.map((_, index) => index + 1));
    expect(seen.at(-1)?.done).toBe(seen.at(-1)?.total);
    expect(seen.every((progress) => progress.done <= progress.total)).toBe(true);
  });

  it("summarises the summaries in more rounds when they are still too long", async () => {
    // Each summary is half the size of its input, so the first round leaves too much for one request.
    const { engine, requests } = fakeEngine(200, (text) =>
      text.slice(0, Math.ceil(text.length / 2)),
    );

    const summary = await summariseSections(sections(40), engine);

    expect(summary).not.toBe("");
    expect(requests.every((text) => Math.ceil(text.length / 4) <= 200)).toBe(true);
    expect(requests.length).toBeGreaterThan(10);
  });

  it("stops after a few rounds when the model does not shorten its input, and hands back what it has", async () => {
    const { engine, requests } = fakeEngine(200, (text) => text);

    const summary = await summariseSections(sections(30), engine);

    expect(summary).toContain("word0");
    expect(requests.length).toBeLessThan(200);
  });

  it("halves a request the model finds too large, because the count of tokens was too hopeful", async () => {
    const { engine, requests, refused } = fakeEngine(200);
    // The count says a token is worth sixteen characters, when it is worth four.
    engine.measure = vi.fn(async (text: string) => Math.ceil(text.length / 16));

    const summary = await summariseSections(sections(10), engine);

    expect(refused.count).toBeGreaterThan(0);
    expect(summary).not.toBe("");
    expect(requests.every((text) => Math.ceil(text.length / 4) <= 200)).toBe(true);
  });

  it("gives up on a request that cannot be made smaller, and passes the failure on", async () => {
    const { engine } = fakeEngine(1);

    await expect(
      summariseSections([{ title: "", text: "a few words here" }], engine),
    ).rejects.toMatchObject({
      name: "QuotaExceededError",
    });
  });

  it("passes on any other failure as it is", async () => {
    const failure = Object.assign(new Error("offline"), { name: "NetworkError" });
    const { engine } = fakeEngine(1000);
    engine.summarize = vi.fn().mockRejectedValue(failure);

    await expect(summariseSections(sections(1), engine)).rejects.toBe(failure);
  });

  it("makes one request for a model with no limit, however long the document is", async () => {
    const { engine, requests } = fakeEngine(Infinity);

    await summariseSections(sections(200), engine);

    expect(requests).toHaveLength(1);
  });

  it("still works when the count of tokens cannot be read", async () => {
    const { engine, requests } = fakeEngine(200);
    engine.measure = vi.fn().mockRejectedValue(new Error("unavailable"));

    await summariseSections(sections(10), engine);

    expect(requests.every((text) => Math.ceil(text.length / 4) <= 200)).toBe(true);
  });

  it("stops before it starts when it is already stopped, and between requests when stopped later", async () => {
    const stopped = new AbortController();
    stopped.abort();
    const { engine, requests } = fakeEngine(200);

    await expect(
      summariseSections(sections(10), engine, { signal: stopped.signal }),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(requests).toEqual([]);

    const later = new AbortController();
    const { engine: second, requests: secondRequests } = fakeEngine(200);
    await expect(
      summariseSections(sections(20), second, {
        signal: later.signal,
        onProgress: vi.fn(({ done }: Progress) => done === 2 && later.abort()),
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(secondRequests).toHaveLength(2);
  });
});
