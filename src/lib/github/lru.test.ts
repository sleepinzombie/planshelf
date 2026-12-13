/**
 * @file Tests for the two small helpers the reader's caches are built from: a cache bounded by
 * the size of what it holds, and a way to make several callers of the same slow call share one
 * run.
 */

import { describe, expect, it } from "vitest";

import { createFlights, createSizedCache } from "./lru";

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
