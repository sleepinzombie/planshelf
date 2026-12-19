/**
 * @file Tests for reading the log of a whole file, front matter included.
 */

import { describe, expect, it } from "vitest";

import { datedLogOf } from "./dated-log";

describe("datedLogOf", () => {
  it("reads the log after the front matter, undated entries included", () => {
    const text = "---\ntitle: x\n---\n# Plan\n\n## Log\n\n- 2026-01-02: b\n- a note\n";

    expect(datedLogOf(text)).toEqual([
      { date: "2026-01-02", body: "b" },
      { date: null, body: "a note" },
    ]);
  });

  it("does not read a log that is in the front matter", () => {
    expect(datedLogOf("---\nnote: |\n  ## Log\n  - 2026-01-01: a\n---\n# Plan\n")).toBeNull();
  });

  it("returns null when there is no log or no dated entry", () => {
    expect(datedLogOf("# Plan\n")).toBeNull();
    expect(datedLogOf("## Log\n\n- only a note\n")).toBeNull();
  });
});
