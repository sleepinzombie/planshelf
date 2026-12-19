/**
 * @file Tests for reading a document's log section into dated entries.
 */

import { describe, expect, it } from "vitest";

import { logOf } from "./log";

describe("logOf", () => {
  it("reads dated bullets in file order, keeping inline Markdown in the body", () => {
    const markdown =
      "# Plan\n\n## Log\n\n- 2026-12-12: created from a chat\n- 2026-12-13: shipped `v1.0.0` and [notes](https://example.com)\n";

    expect(logOf(markdown)).toEqual([
      { date: "2026-12-12", body: "created from a chat" },
      { date: "2026-12-13", body: "shipped `v1.0.0` and [notes](https://example.com)" },
    ]);
  });

  it("keeps wrapped lines and nested lists in the entry's body", () => {
    const markdown =
      "## Log\n\n- 2026-12-14: first line\n  wrapped line\n  - nested one\n  - nested two\n- 2026-12-15: next\n";

    expect(logOf(markdown)).toEqual([
      { date: "2026-12-14", body: "first line\nwrapped line\n- nested one\n- nested two" },
      { date: "2026-12-15", body: "next" },
    ]);
  });

  it("keeps entries without a real ISO date whole and undated, and keeps repeated dates", () => {
    const markdown =
      "## Log\n\n- 2026-12-16: one\n- 2026-12-16: two\n- 16 Dec 2026: written out\n- 2026-02-30: no such day\n* plain note\n";

    expect(logOf(markdown)).toEqual([
      { date: "2026-12-16", body: "one" },
      { date: "2026-12-16", body: "two" },
      { date: null, body: "16 Dec 2026: written out" },
      { date: null, body: "2026-02-30: no such day" },
      { date: null, body: "plain note" },
    ]);
  });

  it("stops at the next heading of the same or a higher level and keeps deeper ones inside", () => {
    const markdown =
      "## Log\n\n- 2026-12-12: a\n\n### Older\n\n- 2026-12-01: b\n\n## Open questions\n\n- not a log entry\n";

    expect(logOf(markdown)?.map(({ body }) => body)).toEqual(["a", "b"]);
  });

  it("ignores headings and bullets that sit inside fenced code, and Log headings in code", () => {
    const markdown =
      "```md\n## Log\n- 2026-01-01: fake\n```\n\n## Log\n\n- 2026-12-12: real\n\n```\n## Other\n```\n\n- 2026-12-13: still the log\n";

    expect(logOf(markdown)?.map(({ body }) => body)).toEqual(["real", "still the log"]);
  });

  it("reads Windows line endings and a closed heading", () => {
    expect(logOf("## Log ##\r\n\r\n- 2026-12-12: a\r\n")).toEqual([
      { date: "2026-12-12", body: "a" },
    ]);
  });

  it("ignores text between bullets that is not part of one", () => {
    expect(
      logOf("## Log\n\nSome intro.\n\n- 2026-12-12: a\n\nA paragraph.\n\n  - lost\n")?.[0]?.date,
    ).toBe("2026-12-12");
  });

  it("returns null when there is no log, or it has no bullets", () => {
    expect(logOf("# Plan\n\nNo log here.\n")).toBeNull();
    expect(logOf("## Log\n\nJust prose.\n")).toBeNull();
    expect(logOf("## Logistics\n\n- 2026-12-12: not it\n")).toBeNull();
  });
});
