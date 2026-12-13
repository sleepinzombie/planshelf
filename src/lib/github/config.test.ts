/**
 * @file Tests for reading which repository to show from the environment, which must name a
 * variable that is wrong without ever repeating its value.
 */

import { describe, expect, it } from "vitest";

import { getRepoConfig } from "./config";

describe("getRepoConfig", () => {
  it("reads the owner and the name", () => {
    expect(
      getRepoConfig({ PLANS_REPO_OWNER: " example-owner ", PLANS_REPO_NAME: "example.plans_1" }),
    ).toEqual({ owner: "example-owner", name: "example.plans_1" });
  });

  it.each([
    [{ PLANS_REPO_NAME: "x" }, "PLANS_REPO_OWNER is not set."],
    [{ PLANS_REPO_OWNER: "x" }, "PLANS_REPO_NAME is not set."],
    [{ PLANS_REPO_OWNER: "a/b", PLANS_REPO_NAME: "x" }, /PLANS_REPO_OWNER is not a valid/],
    [{ PLANS_REPO_OWNER: "-a", PLANS_REPO_NAME: "x" }, /PLANS_REPO_OWNER is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: ".." }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x/../y" }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x y" }, /PLANS_REPO_NAME is not a valid/],
    [{ PLANS_REPO_OWNER: "a", PLANS_REPO_NAME: "x?y=1" }, /PLANS_REPO_NAME is not a valid/],
  ])("refuses %j", (env, message) => {
    expect(() => getRepoConfig(env)).toThrow(message);
  });

  it("names the variable but never repeats a bad value", () => {
    expect(() => getRepoConfig({ PLANS_REPO_OWNER: "bad owner!", PLANS_REPO_NAME: "x" })).toThrow(
      /^PLANS_REPO_OWNER is not a valid GitHub account name\.$/,
    );
  });
});
