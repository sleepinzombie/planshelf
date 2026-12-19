/**
 * @file Tests for picking the newest log entries across documents.
 */

import { describe, expect, it } from "vitest";

import { entry } from "@/test/entries";

import { activityOf } from "./activity";

const alpha = entry("plans/alpha/a.md", "title: A", "status: active");
const beta = entry("docs/beta/b.md", "title: B", "status: current");

describe("activityOf", () => {
  it("picks the newest dated entries across documents, newest first", () => {
    const items = activityOf(
      [
        { entry: alpha, text: "## Log\n\n- 2026-01-01: a1\n- 2026-01-05: a2\n" },
        { entry: beta, text: "## Log\n\n- 2026-01-03: b1\n" },
      ],
      10,
    );

    expect(items.map((item) => [item.date, item.entry.title, item.body])).toEqual([
      ["2026-01-05", "A", "a2"],
      ["2026-01-03", "B", "b1"],
      ["2026-01-01", "A", "a1"],
    ]);
  });

  it("cuts the list to the count and orders a tie by path, then the later entry of a document first", () => {
    const items = activityOf(
      [
        { entry: beta, text: "## Log\n\n- 2026-01-02: b" },
        { entry: alpha, text: "## Log\n\n- 2026-01-02: a first\n- 2026-01-02: a second" },
      ],
      3,
    );

    expect(items.map((item) => item.body)).toEqual(["b", "a second", "a first"]);
    expect(
      activityOf([{ entry: alpha, text: "## Log\n\n- 2026-01-02: x\n- 2026-01-03: y" }], 1),
    ).toHaveLength(1);
  });

  it("leaves out undated entries, documents with no log and documents with no dated entry", () => {
    const items = activityOf(
      [
        { entry: alpha, text: "## Log\n\n- 2026-01-02: dated\n- an undated note\n" },
        { entry: beta, text: "## Log\n\n- only a note\n" },
        { entry: entry("plans/alpha/c.md", "title: C"), text: "# No log here\n" },
      ],
      10,
    );

    expect(items.map((item) => item.body)).toEqual(["dated"]);
  });

  it("tags each entry and reads the log after the front matter", () => {
    const [item] = activityOf(
      [{ entry: alpha, text: "---\ntitle: x\n---\n## Log\n\n- 2026-01-02: v1.0.0 released\n" }],
      5,
    );

    expect(item?.tags).toEqual({ tags: ["release"], version: "v1.0.0" });
  });
});
