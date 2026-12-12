/**
 * @file Tests for working out which file of the repository a relative link or image address
 * means. The repository is made up. The attacks on these have a place in the XSS suite.
 */

import { describe, expect, it } from "vitest";

import { resolveRepoPath, splitTarget } from "./repo-paths";

describe("splitTarget", () => {
  it.each([
    ["a.md", { path: "a.md", fragment: "" }],
    ["./a.md#top", { path: "./a.md", fragment: "top" }],
    ["a.md?x=1#top", { path: "a.md", fragment: "top" }],
    ["a.md#top?not-a-query", { path: "a.md", fragment: "top?not-a-query" }],
    ["#top", { path: "", fragment: "top" }],
    ["?x=1", { path: "", fragment: "" }],
    ["", { path: "", fragment: "" }],
  ])("splits %j", (address, expected) => {
    expect(splitTarget(address)).toEqual(expected);
  });
});

describe("resolveRepoPath", () => {
  const doc = "plans/alpha/2026-01-02-doc.md";

  it.each([
    ["other.md", "plans/alpha/other.md"],
    ["./other.md", "plans/alpha/other.md"],
    ["../beta/third.md", "plans/beta/third.md"],
    ["../../README.md", "README.md"],
    ["/README.md", "README.md"],
    ["/docs/alpha/notes.md", "docs/alpha/notes.md"],
    ["a//b.md", "plans/alpha/a/b.md"],
    ["a/./b.md", "plans/alpha/a/b.md"],
    ["a/../b.md", "plans/alpha/b.md"],
    ["pic%20one.png", "plans/alpha/pic one.png"],
    ["%C3%BCn%C3%AF.md", "plans/alpha/ünï.md"],
  ])("resolves %j to %j", (address, expected) => {
    expect(resolveRepoPath(doc, address)).toBe(expected);
  });

  it.each([
    ["nothing", ""],
    ["a folder", "plans/alpha/"],
    ["a protocol-relative address", "//evil.example/x.png"],
    ["one level too many", "../../../x.md"],
    ["a way out from the root", "/../x.md"],
    ["a root with nothing in it", "/"],
    ["an encoded dot-dot", "%2e%2e/%2e%2e/x.md"],
    ["a half-encoded dot-dot", ".%2e/x.md"],
    ["an encoded slash", "a%2Fb.md"],
    ["an encoded backslash", "a%5Cb.md"],
    ["a backslash", "a\\b.md"],
    ["an encoded control character", "a%00b.md"],
    ["an encoding that is not valid", "%E0%A4%A.md"],
    ["a name that is too long", `${"a".repeat(300)}.md`],
  ])("refuses %s", (_, address) => {
    expect(resolveRepoPath(doc, address)).toBeNull();
  });

  it("never gives a path that leaves the repository or holds a dot part", () => {
    const risky = [
      "..",
      "../..",
      "a/../..",
      "a/../../b",
      "./..",
      "%2e",
      "%2E%2E",
      "..%2f",
      "a/%2e%2e/%2e%2e/b",
    ];
    for (const address of risky) {
      const path = resolveRepoPath("a.md", address);

      expect(path === null || !path.split("/").some((part) => part === ".." || part === ".")).toBe(
        true,
      );
    }
  });
});
