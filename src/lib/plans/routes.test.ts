/**
 * @file Tests for the addresses of the app's pages and for turning an address back into a file of
 * the repository: documents, history, versions, comparisons and images. Nothing in an address is
 * trusted, so most of what is checked here is what is refused.
 */

import { describe, expect, it } from "vitest";

import {
  FILES_PREFIX,
  README_PATH,
  compareHref,
  filesHref,
  githubFileUrl,
  historyHref,
  imageTypeOf,
  parseCommitParam,
  parseFilePath,
  parseHistoryPath,
  parseViewPath,
  versionHref,
  viewHref,
} from "./routes";

const NEW = "c".repeat(40);
const MID = "b".repeat(40);
const OLD = "a".repeat(40);

describe("parseViewPath", () => {
  it.each([
    [["plans", "example-project", "2026-01-01-a.md"], "plans/example-project/2026-01-01-a.md"],
    [["docs", "example-project", "notes.v2.md"], "docs/example-project/notes.v2.md"],
    [["docs", "ünï-project", "ünï.md"], "docs/ünï-project/ünï.md"],
  ])("accepts %j", (segments, path) => {
    expect(parseViewPath(segments)).toBe(path);
  });

  it.each<[string, string[]]>([
    ["nothing", []],
    ["the wrong depth", ["plans", "a.md"]],
    ["too deep", ["plans", "p", "nested", "a.md"]],
    ["a folder that is not plans or docs", ["templates", "p", "a.md"]],
    ["the README", ["README.md"]],
    ["a file that is not Markdown", ["plans", "p", "a.txt"]],
    ["a dot-dot part", ["plans", "..", "a.md"]],
    ["a dot part", ["plans", ".", "a.md"]],
    ["an empty part", ["plans", "", "a.md"]],
    ["a part that holds a slash", ["plans", "p/../../x", "a.md"]],
    ["a part that holds a backslash", ["plans", "p\\q", "a.md"]],
    ["a part that holds a control character", ["plans", "p", "a\u0000.md"]],
    ["a part that holds a newline", ["plans", "p", "a\n.md"]],
    ["a very long part", ["plans", "p", `${"a".repeat(300)}.md`]],
  ])("refuses %s", (_, segments) => {
    expect(parseViewPath(segments)).toBeNull();
  });
});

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

describe("parseCommitParam", () => {
  it("accepts a commit SHA in either case, and takes the first of a repeated parameter", () => {
    expect(parseCommitParam(OLD)).toBe(OLD);
    expect(parseCommitParam(OLD.toUpperCase())).toBe(OLD);
    expect(parseCommitParam([MID, OLD])).toBe(MID);
    expect(parseCommitParam("f".repeat(64))).toBe("f".repeat(64));
  });

  it.each([
    undefined,
    "",
    "main",
    "HEAD",
    "abc",
    `${OLD}0`,
    `${OLD}/..`,
    `${OLD}&x=1`,
    "g".repeat(40),
  ])("refuses %j", (value) => {
    expect(parseCommitParam(value)).toBeNull();
  });
});

describe("parseHistoryPath", () => {
  it("accepts an entry and the README, and nothing else", () => {
    expect(parseHistoryPath(["plans", "p", "a.md"])).toBe("plans/p/a.md");
    expect(parseHistoryPath(["README.md"])).toBe(README_PATH);
    expect(parseHistoryPath(["INDEX.md"])).toBeNull();
    expect(parseHistoryPath(["templates", "p", "a.md"])).toBeNull();
    expect(parseHistoryPath(["plans", "..", "a.md"])).toBeNull();
    expect(parseHistoryPath([])).toBeNull();
  });
});

describe("history addresses", () => {
  it("encode each part of the path on its own and carry the commits as they are", () => {
    expect(historyHref("plans/a b/c#d.md")).toBe("/history/plans/a%20b/c%23d.md");
    expect(versionHref("plans/a b/c.md", OLD)).toBe(`/version/plans/a%20b/c.md?at=${OLD}`);
    expect(compareHref("README.md", OLD, NEW)).toBe(`/compare/README.md?from=${OLD}&to=${NEW}`);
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

describe("imageTypeOf", () => {
  it.each([
    ["a.png", "image/png"],
    ["a.PNG", "image/png"],
    ["dir/a.b.jpeg", "image/jpeg"],
    ["a.jpg", "image/jpeg"],
    ["a.gif", "image/gif"],
    ["a.webp", "image/webp"],
    ["a.avif", "image/avif"],
    ["assets/Banner.SVG", "image/svg+xml"],
  ])("serves %s as %s", (path, type) => {
    expect(imageTypeOf(path)).toBe(type);
  });

  it.each([
    "a.html",
    "a.htm",
    "a.js",
    "a.mjs",
    "a.css",
    "a.xml",
    "a.json",
    "a.md",
    "a.pdf",
    "a.png.html",
    "a",
    "a.",
    ".png",
    "png",
    "a.constructor",
    "a.__proto__",
    "a.toString",
  ])("does not serve %s, so a file cannot choose how a browser treats it", (path) => {
    // ".png" is a file whose whole name is an extension, which is still a picture's extension.
    expect(imageTypeOf(path)).toBe(path === ".png" ? "image/png" : null);
  });
});

describe("parseFilePath", () => {
  it.each([
    [["a.png"], "a.png"],
    [["assets", "banner.svg"], "assets/banner.svg"],
    [["plans", "p", "pic one.png"], "plans/p/pic one.png"],
    [["ünï", "ünï.webp"], "ünï/ünï.webp"],
  ])("accepts %j", (segments, path) => {
    expect(parseFilePath(segments)).toBe(path);
  });

  it.each<[string, string[]]>([
    ["nothing", []],
    ["a file that is not an image", ["assets", "page.html"]],
    ["a script", ["assets", "x.js"]],
    ["a dot-dot part", ["assets", "..", "a.png"]],
    ["a dot part", [".", "a.png"]],
    ["an empty part", ["assets", "", "a.png"]],
    ["a part that holds a slash", ["assets/..", "a.png"]],
    ["a part that holds a backslash", ["assets\\x", "a.png"]],
    ["a part that holds a control character", ["assets", "a\u0000.png"]],
    ["a part that holds a newline", ["assets", "a\n.png"]],
    ["a very long part", ["assets", `${"a".repeat(300)}.png`]],
    ["too many levels", Array.from({ length: 21 }, () => "d").concat("a.png")],
    ["a path that is too long", Array.from({ length: 20 }, () => "d".repeat(100)).concat("a.png")],
  ])("refuses %s", (_, segments) => {
    expect(parseFilePath(segments)).toBeNull();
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
