/**
 * @file Attacks the Markdown pipeline with every hostile input in every place of a document, in a
 * repository with real files in it, so links and images can resolve to something. The twin of
 * `xss-empty-repo.test.ts`, which Vitest runs in parallel with this file.
 */

import { describe, expect, it } from "vitest";

import { attack, RICH_REPO } from "@/test/xss-checks";
import { CONTEXTS, VECTORS } from "@/test/xss-vectors";

describe("the pipeline under attack, in a repository with files in it", () => {
  it.each(CONTEXTS)("keeps every hostile input safe %s", (_, wrap) => {
    const unsafe = VECTORS.flatMap((vector) =>
      attack(wrap(vector), RICH_REPO).map(
        (problem) => `${JSON.stringify(wrap(vector))}: ${problem}`,
      ),
    );

    expect(unsafe).toEqual([]);
  });
});
