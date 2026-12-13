/**
 * @file Tests for deciding whether a document has any front matter details to show.
 */

import { describe, expect, it } from "vitest";

import { entry } from "@/test/entries";

import { hasDetails } from "./front-matter-card";

describe("hasDetails", () => {
  it("is false for an entry with nothing but a title and a status", () => {
    expect(hasDetails(entry("plans/p/a.md", "title: A", "status: active"))).toBe(false);
  });

  it.each([
    ["a start date", "created: 2026-01-01"],
    ["an update date", "updated: 2026-01-01"],
    ["repos", "repos: [example-owner/example-plans]"],
    ["a replaced entry", "supersedes: plans/p/old.md"],
    ["related entries", "related: [plans/p/b.md]"],
  ])("is true for an entry with %s", (_, field) => {
    expect(hasDetails(entry("plans/p/a.md", "title: A", field))).toBe(true);
  });
});
