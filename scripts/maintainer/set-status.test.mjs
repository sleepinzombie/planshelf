/**
 * @file Tests for the argument handling of the project status script. The `gh` calls are not
 * exercised here; they are checked by running the script against the real project.
 */

import { describe, expect, it } from "vitest";

import { parseArgs } from "./set-status.mjs";

describe("parseArgs", () => {
  it.each([
    [["12", "todo"], { issue: 12, status: "Todo" }],
    [["#12", "in-progress"], { issue: 12, status: "In Progress" }],
    [["7", "in-review"], { issue: 7, status: "In Review" }],
    [["7", "done"], { issue: 7, status: "Done" }],
  ])("reads %j", (args, expected) => {
    expect(parseArgs(args)).toEqual(expected);
  });

  it.each([
    [[]],
    [["abc", "todo"]],
    [["0", "todo"]],
    [["1.5", "todo"]],
    [["12"]],
    [["12", "In Progress"]],
    [["12", "toString"]],
  ])("rejects %j with the usage line", (args) => {
    expect(() => parseArgs(args)).toThrow(/Usage: bun run status/);
  });
});
