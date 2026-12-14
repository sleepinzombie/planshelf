/**
 * @file Attacks the Markdown pipeline with every hostile input in every place of a document, in a
 * repository with nothing in it. The attacks are split over two files, by repository, so that
 * Vitest runs them in parallel; the checks they make are in `@/test/xss-checks`.
 */

import { describe, expect, it } from "vitest";

import { attack } from "@/test/xss-checks";
import { CONTEXTS, VECTORS } from "@/test/xss-vectors";
import { NO_REPO } from "@/lib/markdown/context";

describe("the pipeline under attack, in a repository with nothing in it", () => {
  it.each(CONTEXTS)("keeps every hostile input safe %s", (_, wrap) => {
    const unsafe = VECTORS.flatMap((vector) =>
      attack(wrap(vector), NO_REPO).map((problem) => `${JSON.stringify(wrap(vector))}: ${problem}`),
    );

    expect(unsafe).toEqual([]);
  });

  it("covers a good number of vectors in a good number of places", () => {
    expect(VECTORS.length).toBeGreaterThan(290);
    expect(CONTEXTS.length).toBeGreaterThanOrEqual(12);
  });
});
