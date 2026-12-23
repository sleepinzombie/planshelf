/**
 * @file Tests for reading the settings of the write path, which must name a bad variable without
 * ever repeating its value.
 */

import { describe, expect, it } from "vitest";

import { getWriteConfig } from "./config";

const GOOD = {
  PLANS_COMMIT_NAME: "Example Person",
  PLANS_COMMIT_EMAIL: "person@example.com",
  PLANS_TIMEZONE: "Europe/Paris",
};

describe("getWriteConfig", () => {
  it("reads the author and the time zone", () => {
    expect(getWriteConfig(GOOD)).toEqual({
      author: { name: "Example Person", email: "person@example.com" },
      timeZone: "Europe/Paris",
    });
  });

  it("trims the values", () => {
    expect(getWriteConfig({ ...GOOD, PLANS_COMMIT_NAME: "  Example Person " }).author.name).toBe(
      "Example Person",
    );
  });

  it.each(["PLANS_COMMIT_NAME", "PLANS_COMMIT_EMAIL", "PLANS_TIMEZONE"])(
    "refuses to run when %s is unset or blank",
    (name) => {
      expect(() => getWriteConfig({ ...GOOD, [name]: undefined })).toThrow(`${name} is not set.`);
      expect(() => getWriteConfig({ ...GOOD, [name]: "   " })).toThrow(`${name} is not set.`);
    },
  );

  it.each([
    ["PLANS_COMMIT_NAME", "Example <person@example.com>"],
    ["PLANS_COMMIT_NAME", "Example\nPerson"],
    ["PLANS_COMMIT_NAME", "x".repeat(101)],
    ["PLANS_COMMIT_EMAIL", "not an email"],
    ["PLANS_COMMIT_EMAIL", "a@b"],
    ["PLANS_COMMIT_EMAIL", "a@b.com> <c@d.com"],
    ["PLANS_TIMEZONE", "Nowhere/Land"],
  ])("refuses %s of %j, without repeating it", (name, value) => {
    let message = "";
    try {
      getWriteConfig({ ...GOOD, [name]: value });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain(name);
    expect(message).not.toContain(value.trim() === "" ? "\0" : value);
  });
});
