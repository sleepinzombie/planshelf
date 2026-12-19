/**
 * @file Tests for tagging a log entry as a decision, a release or a merged pull request.
 */

import { describe, expect, it } from "vitest";

import { tagsOf } from "./log-tags";

describe("tagsOf", () => {
  it("tags a decision", () => {
    expect(tagsOf("tabs are collapsed after three lines (decisions 7 and 8)")).toEqual({
      tags: ["decision"],
      version: null,
    });
    expect(tagsOf("We decided to keep the old layout.").tags).toEqual(["decision"]);
  });

  it("tags a release only when a release verb and a version are both there, and gives the version", () => {
    expect(tagsOf("`v0.2.0` released through the first release pull request")).toEqual({
      tags: ["release"],
      version: "v0.2.0",
    });
    expect(tagsOf("the workflow tagged 1.4.0-rc.1 and published its notes").version).toBe(
      "v1.4.0-rc.1",
    );
    expect(tagsOf("upgraded the parser to v2.3.1").tags).toEqual([]);
    expect(tagsOf("the release workflow was fixed").tags).toEqual([]);
  });

  it("does not take a longer number or a date for a version", () => {
    expect(tagsOf("released 1.2.3.4 on 2026-12-19").version).toBeNull();
  });

  it("tags a merged pull request, and not a merge engine or a merge commit", () => {
    expect(tagsOf("the structure rules are merged, so lint fails oversized files").tags).toEqual([
      "merged",
    ]);
    expect(tagsOf("the merge engine is split into seven modules").tags).toEqual([]);
    expect(tagsOf("main went into release with a merge commit").tags).toEqual([]);
  });

  it("does not tag a pull request that is not merged yet", () => {
    expect(tagsOf("the pull request is not merged yet").tags).toEqual([]);
    expect(tagsOf("the change was unmerged again").tags).toEqual([]);
  });

  it("gives several tags in a fixed order", () => {
    expect(
      tagsOf("merged the bump, then v1.0.0 was released; we decided to wait for the next one"),
    ).toEqual({
      tags: ["decision", "release", "merged"],
      version: "v1.0.0",
    });
  });

  it("gives no tags for plain text", () => {
    expect(tagsOf("created from a planning chat")).toEqual({ tags: [], version: null });
  });
});
