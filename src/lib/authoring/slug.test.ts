/**
 * @file Tests for making slugs and paths for new entries.
 */

import { describe, expect, it } from "vitest";

import { KEBAB, entryPath, slugify } from "./slug";

describe("slugify", () => {
  it("lower-cases and joins the words with hyphens", () => {
    expect(slugify("Search Redesign")).toBe("search-redesign");
    expect(slugify("  C# rewrite: phase 2!  ")).toBe("c-rewrite-phase-2");
  });

  it("keeps only the first six words", () => {
    expect(slugify("one two three four five six seven eight")).toBe("one-two-three-four-five-six");
  });

  it("is empty for a title with no letters or digits", () => {
    expect(slugify("日本語")).toBe("");
    expect(slugify("---")).toBe("");
  });

  it("always gives kebab-case", () => {
    expect(KEBAB.test(slugify("Anything: goes, here"))).toBe(true);
  });
});

describe("entryPath", () => {
  it("dates a plan and leaves a doc undated", () => {
    expect(entryPath("plan", "alpha", "idea", "2026-01-02")).toBe("plans/alpha/2026-01-02-idea.md");
    expect(entryPath("doc", "alpha", "idea", "2026-01-02")).toBe("docs/alpha/idea.md");
  });
});
