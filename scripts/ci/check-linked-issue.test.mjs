/**
 * @file Tests for the check that every pull request names the issue it closes.
 */

import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

import { EXIT_LINKED, EXIT_UNLINKED, hasClosingReference, run } from "./check-linked-issue.mjs";

describe("hasClosingReference", () => {
  it.each([
    "Closes #12",
    "closes #12",
    "Fixes: #3",
    "Resolved #7.",
    "Part of the work.\n\nClose #1",
    "Closes example-owner/example-repo#4",
    "Closes https://github.com/example-owner/example-repo/issues/9",
  ])("accepts %j", (body) => {
    expect(hasClosingReference(body)).toBe(true);
  });

  it.each([
    "",
    undefined,
    "Relates to #12",
    "Closes #",
    "#12",
    "Encloses #12",
    "<!-- For example Closes #12 -->",
  ])("rejects %j", (body) => {
    expect(hasClosingReference(body)).toBe(false);
  });

  it("rejects the untouched pull request template", () => {
    const template = readFileSync(".github/pull_request_template.md", "utf8");
    expect(hasClosingReference(template)).toBe(false);
  });
});

describe("run", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The script reports on the console, which would clutter the test output.
  it("maps the result to an exit code", () => {
    const infoLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(run({ PR_BODY: "Fixes #3" })).toBe(EXIT_LINKED);
    expect(infoLog).toHaveBeenCalledTimes(1);
    expect(run({})).toBe(EXIT_UNLINKED);
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("Closes #12"));
  });
});
