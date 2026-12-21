/**
 * @file Tests for which paths the app may write, including the ways a path can be made to point
 * somewhere else.
 */

import { describe, expect, it } from "vitest";

import { isWritablePath } from "./paths";

describe("isWritablePath", () => {
  it.each([
    "INDEX.md",
    "plans/example-project/2026-01-01-example.md",
    "docs/example-project/notes.md",
    "plans/Example_Project.v2/a.b-c.md",
  ])("allows %s", (path) => {
    expect(isWritablePath(path)).toBe(true);
  });

  it.each([
    ["a workflow file", ".github/workflows/ci.yml"],
    ["the readme", "README.md"],
    ["a file that is not Markdown", "plans/example-project/script.sh"],
    ["a file straight under plans", "plans/example.md"],
    ["a file two levels below a project", "plans/example-project/sub/example.md"],
    ["a parent folder as the project", "plans/../example.md"],
    ["a path that climbs out", "plans/../../README.md"],
    ["a dot as the project", "plans/./example.md"],
    ["a hidden file", "plans/example-project/.hidden.md"],
    ["a file named with only dots", "plans/example-project/...md"],
    ["a leading slash", "/plans/example-project/a.md"],
    ["a backslash", "plans\\example-project\\a.md"],
    ["a percent escape", "plans/example-project/a%2e%2e.md"],
    ["an encoded slash", "plans/example-project%2f..%2fa.md"],
    ["a null byte", "plans/example-project/a\0.md"],
    ["a line break", "plans/example-project/a\n.md"],
    ["a space", "plans/example project/a.md"],
    ["a letter outside ASCII", "plans/example-project/é.md"],
    ["the index in another case", "index.md"],
    ["the index in a folder", "plans/INDEX.md"],
    ["an empty path", ""],
    ["a path that is far too long", `plans/example-project/${"a".repeat(300)}.md`],
  ])("refuses %s", (_name, path) => {
    expect(isWritablePath(path)).toBe(false);
  });
});
