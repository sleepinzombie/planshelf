/**
 * @file Tests of how a document's repositories reach its rendering context.
 */

import { describe, expect, it } from "vitest";

import { isRepoName, repoContextOf } from "./context";

/**
 * Builds the context of a document that lists some repositories.
 * @param repos - The values listed in the document's front matter.
 * @returns The context.
 */
const contextFor = (repos: string[]) =>
  repoContextOf({
    path: "plans/alpha/a.md",
    files: new Set(),
    entries: new Set(),
    repos,
    sha: "abc",
    repo: { owner: "example-owner", name: "example-plans" },
  });

describe("repoContextOf", () => {
  it("keeps one repository", () => {
    expect(contextFor(["example-owner/example-repo"]).repos).toEqual([
      "example-owner/example-repo",
    ]);
  });

  it("keeps several repositories in the order they are listed", () => {
    expect(contextFor(["b-owner/b.repo", "a_owner/a-repo"]).repos).toEqual([
      "b-owner/b.repo",
      "a_owner/a-repo",
    ]);
  });

  it("has none when the document lists none", () => {
    expect(contextFor([]).repos).toEqual([]);
  });

  it("drops values that are not an owner and a name", () => {
    const bad = ["no-slash", "a/b/c", "a/", "/b", "./b", "a/..", "../b", "a b/c", "a/b?x", "a/b#1"];

    expect(contextFor([...bad, "example-owner/example-repo"]).repos).toEqual([
      "example-owner/example-repo",
    ]);
  });
});

describe("isRepoName", () => {
  it("rejects a name with a line break at the end", () => {
    expect(isRepoName("example-owner/example-repo\n")).toBe(false);
  });
});
