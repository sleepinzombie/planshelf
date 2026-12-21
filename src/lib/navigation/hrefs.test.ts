/**
 * @file Tests for the addresses of the app's pages and routes, built from the path of a file and
 * from filters. Each part of a path is encoded on its own, and an address must lead back to the
 * path it was built from.
 */

import { describe, expect, it } from "vitest";

import {
  FILES_PREFIX,
  changesHref,
  compareHref,
  editHref,
  filesHref,
  githubFileUrl,
  historyHref,
  listHref,
  logHref,
  versionHref,
  viewHref,
} from "./hrefs";
import { parseFilePath, parseHistoryPath, parseViewPath } from "./paths";

const NEW = "c".repeat(40);
const OLD = "a".repeat(40);

describe("viewHref and githubFileUrl", () => {
  it("encode each part of a path on its own and keep the slashes", () => {
    expect(viewHref("plans/a b/c#d?.md")).toBe("/view/plans/a%20b/c%23d%3F.md");
    expect(
      githubFileUrl({ owner: "example-owner", name: "example-plans" }, "abc123", "plans/a b/c.md"),
    ).toBe("https://github.com/example-owner/example-plans/blob/abc123/plans/a%20b/c.md");
  });

  it("make addresses that parseViewPath reads back as the same path", () => {
    const path = "docs/ünï project/a #1.md";
    const segments = viewHref(path)
      .slice("/view/".length)
      .split("/")
      .map((part) => decodeURIComponent(part));

    expect(parseViewPath(segments)).toBe(path);
  });
});

describe("history addresses", () => {
  it("encode each part of the path on its own and carry the commits as they are", () => {
    expect(historyHref("plans/a b/c#d.md")).toBe("/history/plans/a%20b/c%23d.md");
    expect(versionHref("plans/a b/c.md", OLD)).toBe(`/version/plans/a%20b/c.md?at=${OLD}`);
    expect(compareHref("README.md", OLD, NEW)).toBe(`/compare/README.md?from=${OLD}&to=${NEW}`);
    expect(changesHref("plans/a b/c#d.md")).toBe("/changes/plans/a%20b/c%23d.md");
    expect(changesHref("README.md", OLD)).toBe(`/changes/README.md?since=${OLD}`);
    expect(logHref("plans/a b/c#d.md")).toBe("/log/plans/a%20b/c%23d.md");
    expect(editHref("plans/a b/c#d.md")).toBe("/edit/plans/a%20b/c%23d.md");
  });

  it("make addresses that parseHistoryPath reads back as the same path", () => {
    const path = "docs/ünï project/a #1.md";
    const segments = historyHref(path)
      .slice("/history/".length)
      .split("/")
      .map((part) => decodeURIComponent(part));

    expect(parseHistoryPath(segments)).toBe(path);
  });
});

describe("filesHref", () => {
  it("encodes each part on its own, keeps the slashes and reads back as the same path", () => {
    const path = "assets/a b#c?.png";

    expect(filesHref(path)).toBe(`${FILES_PREFIX}assets/a%20b%23c%3F.png`);
    expect(
      parseFilePath(
        filesHref(path)
          .slice(FILES_PREFIX.length)
          .split("/")
          .map((part) => decodeURIComponent(part)),
      ),
    ).toBe(path);
  });
});

describe("listHref", () => {
  it("leaves out empty filters and escapes the rest", () => {
    expect(listHref({})).toBe("/entries");
    expect(listHref({ project: "alpha", status: "" })).toBe("/entries?project=alpha");
    expect(listHref({ project: "a&b=c d", status: "all" })).toBe(
      "/entries?project=a%26b%3Dc+d&status=all",
    );
  });
});
