/**
 * @file Tests for the front matter parser, run against made-up text that copies the quirks of
 * real files: an unquoted colon in a title, a `#` in a title, flow lists and empty fields.
 */

import { describe, expect, it } from "vitest";

import { parseFlowList, parseFrontMatter, stripFrontMatter } from "./front-matter";

describe("parseFrontMatter", () => {
  it("reads flat fields and keeps an unquoted colon inside a value", () => {
    const text = [
      "---",
      "title: Example plan: phase one, then phase two",
      "project: example-project",
      "status: draft",
      "created: 2026-01-02",
      "---",
      "# Body",
    ].join("\n");

    expect(parseFrontMatter(text)).toEqual({
      title: "Example plan: phase one, then phase two",
      project: "example-project",
      status: "draft",
      created: "2026-01-02",
    });
  });

  it("keeps a # that is part of a value and drops a comment that follows a value", () => {
    const text = [
      "---",
      "title: Rewrite it in C# and F#",
      "status: active   # moved on from draft",
      "source: https://example.com/page#section",
      "---",
    ].join("\n");

    expect(parseFrontMatter(text)).toEqual({
      title: "Rewrite it in C# and F#",
      status: "active",
      source: "https://example.com/page#section",
    });
  });

  it("keeps a comment as the value of an empty field, because no value is left to precede it", () => {
    expect(
      parseFrontMatter("---\nsupersedes:            # path of the plan it replaces\n---\n"),
    ).toEqual({
      supersedes: "# path of the plan it replaces",
    });
    expect(parseFrontMatter("---\nsupersedes:\n---\n")).toEqual({ supersedes: "" });
  });

  it("takes the quotes off a value, single or double, however many there are", () => {
    const text = `---\na: "quoted"\nb: 'single'\nc: "with: colon"\nd: it's fine\ne: ""\n---\n`;

    expect(parseFrontMatter(text)).toEqual({
      a: "quoted",
      b: "single",
      c: "with: colon",
      d: "it's fine",
      e: "",
    });
  });

  it("keeps a flow list as text", () => {
    expect(parseFrontMatter("---\nrepos: [example/one, example/two]\nempty: []\n---\n")).toEqual({
      repos: "[example/one, example/two]",
      empty: "[]",
    });
  });

  it("skips lines that are not key: value, and keeps the last of a repeated key", () => {
    const text =
      "---\ntitle: First\n- stray list item\n  indented: no\n\nnot a field\ntitle: Second\n---\n";

    expect(parseFrontMatter(text)).toEqual({ title: "Second" });
  });

  it("reads a file saved with Windows or old Mac line endings, the way a Unix one reads", () => {
    const lines = ["title: Example", "status: draft"];

    expect(parseFrontMatter(`---\n${lines.join("\r\n")}\n---\n`)).toEqual({
      title: "Example",
      status: "draft",
    });
    expect(parseFrontMatter(`---\n${lines.join("\r")}\n---\n`)).toEqual({
      title: "Example",
      status: "draft",
    });
  });

  it.each([
    ["no front matter", "# Just a heading\n\ntitle: not a field\n"],
    ["a block that never closes", "---\ntitle: Example\n# Body\n"],
    ["a block that does not start on the first line", "\n---\ntitle: Example\n---\n"],
    ["a block opened with CRLF", "---\r\ntitle: Example\r\n---\r\n"],
    ["an empty file", ""],
  ])("finds no fields in %s", (_, text) => {
    expect(parseFrontMatter(text)).toEqual({});
  });
});

describe("parseFlowList", () => {
  it.each([
    ["[a, b]", ["a", "b"]],
    ["[owner/one,owner/two]", ["owner/one", "owner/two"]],
    ["['quoted', \"also\"]", ["quoted", "also"]],
    ["owner/name", ["owner/name"]],
    ["[ spaced ,  out ]", ["spaced", "out"]],
    ["[a, , b,]", ["a", "b"]],
    ["[]", []],
    ["", []],
  ])("reads %j as %j", (value, expected) => {
    expect(parseFlowList(value)).toEqual(expected);
  });
});

describe("stripFrontMatter", () => {
  it.each([
    ["---\ntitle: Example\n---\n# Body", "# Body"],
    ["---\ntitle: Example\n---   \n\n# Body", "\n# Body"],
    ["---\ntitle: Example\n---", ""],
    ["---\n---\n# Body", "---\n---\n# Body"],
    ["# No front matter\n", "# No front matter\n"],
    ["---\ntitle: never closes\n# Body", "---\ntitle: never closes\n# Body"],
    ["", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(stripFrontMatter(input)).toBe(expected);
  });
});
