/**
 * @file Tests for the search page's content: the form, what it says about the results, and what each one
 * shows.
 */

import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { markWords } from "@/lib/catalog/search";
import { twoProjectEntries as entries } from "@/test/entries";
import { html } from "@/test/render";

import { SearchResults } from "./search-results";

describe("SearchResults", () => {
  it("shows each result's project in the colour it has among all projects", () => {
    const entry = entries.find((candidate) => candidate.project === "beta")!;
    const results = [{ entry, title: markWords(entry.title, []), snippet: null, score: 1 }];
    const out = html(
      createElement(SearchResults, { query: "x", results, projects: ["alpha", "beta"] }),
    );

    expect(out).toMatch(/bg-project-2"><\/span>beta<\/span>/);
    expect(out).toContain("1 match.");
  });

  it("asks for a word before anything is searched for, and says when nothing matches", () => {
    const empty = html(createElement(SearchResults, { query: "", results: null }));
    const none = html(createElement(SearchResults, { query: "zzz", results: [] }));

    expect(empty).toContain("Every word must");
    expect(none).toContain("Nothing matches.");
  });
});
