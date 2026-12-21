/**
 * @file Tests for the checks a commit request passes before anything is sent.
 */

import { describe, expect, it } from "vitest";

import { isWriteError } from "./errors";
import { MAX_FILES, MAX_FILE_BYTES, checkRequest, type CommitRequest } from "./request";

const GOOD: CommitRequest = {
  baseSha: "a".repeat(40),
  message: "Update a plan",
  files: [{ path: "INDEX.md", text: "# Index\n" }],
};

/**
 * Runs the check and gives back the kind of error it threw.
 * @param over - What differs from a good request.
 * @returns The kind, or null when the request passed.
 */
const kindOf = (over: Partial<CommitRequest>): string | null => {
  try {
    checkRequest({ ...GOOD, ...over });
    return null;
  } catch (error) {
    return isWriteError(error) ? error.kind : "other";
  }
};

describe("checkRequest", () => {
  it("passes a good request, with a 64-digit SHA as well", () => {
    expect(kindOf({})).toBeNull();
    expect(kindOf({ baseSha: "a".repeat(64) })).toBeNull();
  });

  it.each([
    ["a base that is not a SHA", { baseSha: "HEAD" }],
    ["an upper-case SHA", { baseSha: "A".repeat(40) }],
    ["an empty message", { message: "" }],
    ["a message that holds a null byte", { message: "a\0b" }],
    ["a message that is too long", { message: "x".repeat(4001) }],
    ["no files", { files: [] }],
    [
      "too many files",
      {
        files: Array.from({ length: MAX_FILES + 1 }, (_, i) => ({
          path: `docs/example-project/a${i}.md`,
          text: "x",
        })),
      },
    ],
    ["a path that is not allowed", { files: [{ path: "package.json", text: "{}" }] }],
    [
      "a path given twice",
      {
        files: [
          { path: "INDEX.md", text: "a" },
          { path: "INDEX.md", text: "b" },
        ],
      },
    ],
    ["text with a null byte", { files: [{ path: "INDEX.md", text: "a\0" }] }],
    [
      "text that is too large",
      { files: [{ path: "INDEX.md", text: "x".repeat(MAX_FILE_BYTES + 1) }] },
    ],
  ])("refuses %s", (_name, over) => {
    expect(kindOf(over)).toBe("refused");
  });

  it("counts the size in bytes, not characters", () => {
    const text = "é".repeat(MAX_FILE_BYTES / 2 + 1);
    expect(kindOf({ files: [{ path: "INDEX.md", text }] })).toBe("refused");
  });

  it("never puts a value of the request in the error", () => {
    try {
      checkRequest({ ...GOOD, files: [{ path: "secret/location.txt", text: "x" }] });
    } catch (error) {
      expect((error as Error).message).not.toContain("secret/location");
    }
  });
});
