/**
 * @file Tests for getting from the path in a request back to a file of the repository. Nothing in
 * a path is trusted, so most of what is checked here is what is refused.
 */

import { describe, expect, it } from "vitest";

import { README_PATH } from "@/lib/catalog/entries";
import {
  parseCommitParam,
  parseDateParam,
  parseFilePath,
  parseHistoryPath,
  parseViewPath,
} from "./paths";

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

describe("parseDateParam", () => {
  it.each(["2026-12-15", "2024-02-29", "2026-01-01"])("accepts %s", (date) => {
    expect(parseDateParam(date)).toBe(date);
    expect(parseDateParam([date, "2020-01-01"])).toBe(date);
  });

  it.each([
    ["nothing", undefined],
    ["an empty value", ""],
    ["a day that does not exist", "2026-02-30"],
    ["a day in a year that is not a leap year", "2026-02-29"],
    ["a month that does not exist", "2026-13-01"],
    ["a date with a time", "2026-12-15T10:00:00Z"],
    ["another order", "15-12-2026"],
    ["white space around it", " 2026-12-15"],
    ["words", "yesterday"],
  ])("refuses %s", (_, value) => {
    expect(parseDateParam(value)).toBeNull();
  });
});
