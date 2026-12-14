/**
 * @file Tests for the leak check. They use made-up owner and name values only; the real ones
 * exist only in CI secrets.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildPattern,
  EXIT_CLEAN,
  EXIT_LEAK,
  EXIT_MISCONFIGURED,
  findLeakLines,
  run,
} from "./check-leaks.mjs";

const pattern = buildPattern("example-owner", "secret.notes");

describe("buildPattern", () => {
  it.each([
    "see example-owner/secret.notes for details",
    "https://github.com/Example-Owner/Secret.Notes/blob/main/x.md",
    "git@github.com:example-owner/secret.notes.git",
    "https://api.github.com/repos/example-owner%2Fsecret.notes",
    "(example-owner/secret.notes)",
    "It reads example-owner/secret.notes.",
  ])("matches %s", (text) => {
    expect(pattern.test(text)).toBe(true);
  });

  it.each([
    "secret.notes on its own is ordinary prose",
    "example-owner/secret.notes-archive",
    "another-example-owner/secret.notes",
    "example-owner/secretxnotes",
    "example-owner / secret.notes",
  ])("does not match %s", (text) => {
    expect(pattern.test(text)).toBe(false);
  });
});

describe("findLeakLines", () => {
  it("reports 1-based line numbers", () => {
    const text = "first\nexample-owner/secret.notes\r\nthird\nEXAMPLE-OWNER:SECRET.NOTES";
    expect(findLeakLines(text, pattern)).toEqual([2, 4]);
  });
});

describe("run", () => {
  /** @type {import("vitest").MockInstance} */
  let errorLog;
  /** @type {import("vitest").MockInstance} */
  let infoLog;

  // The script reports on the console, which would clutter the test output.
  beforeEach(() => {
    errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    infoLog = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fails closed when either variable is missing", () => {
    expect(run({ PLANS_REPO_OWNER: "example-owner" })).toBe(EXIT_MISCONFIGURED);
    expect(run({ PLANS_REPO_NAME: "secret.notes" })).toBe(EXIT_MISCONFIGURED);
    expect(run({ PLANS_REPO_OWNER: " ", PLANS_REPO_NAME: "secret.notes" })).toBe(
      EXIT_MISCONFIGURED,
    );
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("must both be set"));
  });

  // `run` also scans the tracked files, including this one, so the pair used below is only ever
  // assembled at runtime and never appears joined in the source.
  const owner = "unrelated-owner";
  const name = "unrelated-name";

  it("fails on a pull request title that mentions the pair", () => {
    expect(
      run({ PLANS_REPO_OWNER: owner, PLANS_REPO_NAME: name, PR_TITLE: `Reads ${owner}/${name}` }),
    ).toBe(EXIT_LEAK);
    expect(errorLog).toHaveBeenCalledWith("  pull request title");
  });

  it("passes when nothing mentions the pair", () => {
    expect(
      run({ PLANS_REPO_OWNER: owner, PLANS_REPO_NAME: name, PR_TITLE: "feat: something else" }),
    ).toBe(EXIT_CLEAN);
    expect(infoLog).toHaveBeenCalledWith("check-leaks: no mentions found.");
  });
});
