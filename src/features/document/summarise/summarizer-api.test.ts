/**
 * @file Tests for the helpers around the browser's Summarizer API: finding it, and what the reader
 * is told when it fails. A stand-in is put on the page, because the test runs without a browser.
 */

import { afterEach, describe, expect, it, vi } from "vitest";

import { describeFailure, errorName, summarizerApi } from "./summarizer-api";

afterEach(() => vi.unstubAllGlobals());

describe("summarizerApi", () => {
  it("is nothing when the browser has no Summarizer, as on a server", () => {
    expect(summarizerApi()).toBeUndefined();
  });

  it("is the browser's Summarizer when it has one", () => {
    const api = {
      availability: vi.fn().mockResolvedValue("available"),
      create: vi.fn().mockResolvedValue({}),
    };
    vi.stubGlobal("Summarizer", api);

    expect(summarizerApi()).toBe(api);
  });
});

describe("errorName", () => {
  it("reads the name of anything that has one, and is empty for anything else", () => {
    expect(errorName(new DOMException("x", "NetworkError"))).toBe("NetworkError");
    expect(errorName({ name: "Odd" })).toBe("Odd");
    expect(errorName("text")).toBe("");
    expect(errorName(null)).toBe("");
  });
});

describe("describeFailure", () => {
  it.each([
    ["NotSupportedError", /cannot summarise this document/],
    ["NetworkError", /could not be downloaded/],
    ["NotAllowedError", /needs a click/],
    ["QuotaExceededError", /too large/],
    ["SomethingElse", /Summarising failed/],
  ])("says what %s means in words", (name, words) => {
    expect(describeFailure(Object.assign(new Error("fixed"), { name }))).toMatch(words);
  });

  it("never repeats the browser's own message, which the app has not checked", () => {
    const out = describeFailure(
      Object.assign(new Error("<img src=x onerror=alert(1)>"), { name: "Odd" }),
    );

    expect(out).not.toContain("<img");
  });
});
