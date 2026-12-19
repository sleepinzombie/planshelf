/**
 * @file Tests for reading the lookup allowlist from the environment, which must name the variable
 * when it is wrong without ever repeating its value.
 */

import { describe, expect, it } from "vitest";

import { getLookupRepositories } from "./lookup-config";

describe("getLookupRepositories", () => {
  it("reads a list, trimming spaces and dropping repeats and empty items", () => {
    expect(
      getLookupRepositories({
        LOOKUP_REPOSITORIES: " example-owner/one ,example-owner/two,, example-owner/one,",
      }),
    ).toEqual(["example-owner/one", "example-owner/two"]);
  });

  it.each([undefined, "", "   ", " , "])("means unavailable when it is %j", (value) => {
    expect(getLookupRepositories({ LOOKUP_REPOSITORIES: value })).toEqual([]);
  });

  it.each(["example-owner", "a/b/c", "a/..", "../b", "a/b c", "a/b?x=1", "a/b;c/d"])(
    "refuses %j, naming the variable and not repeating the value",
    (value) => {
      expect(() => getLookupRepositories({ LOOKUP_REPOSITORIES: `ok/ok,${value}` })).toThrow(
        /^LOOKUP_REPOSITORIES must list repositories as owner\/name, separated by commas\.$/,
      );
    },
  );
});
