/**
 * @file Tests for the allowlist, the app origin and the rest of the sign-in settings read from
 * the environment.
 */

import { describe, expect, it } from "vitest";

import { getAuthConfig, parseAllowlist, parseAppOrigin } from "./config";

describe("parseAllowlist", () => {
  it("reads numeric IDs separated by commas", () => {
    expect(parseAllowlist(" 123, 456,,")).toEqual(new Set([123, 456]));
  });

  it.each(["", " , ", "123,abc", "octocat", "12.5", "-1", "0"])("refuses %j", (raw) => {
    expect(() => parseAllowlist(raw)).toThrow(/ALLOWED_GITHUB_USER_IDS/);
  });
});

describe("parseAppOrigin", () => {
  it.each([
    ["https://example.com", "https://example.com"],
    ["https://example.com/", "https://example.com"],
    ["http://localhost:3000", "http://localhost:3000"],
  ])("accepts %j", (raw, expected) => {
    expect(parseAppOrigin(raw)).toBe(expected);
  });

  it.each([
    "example.com",
    "http://example.com",
    "https://example.com/app",
    "https://example.com?x=1",
  ])("refuses %j", (raw) => {
    expect(() => parseAppOrigin(raw)).toThrow(/APP_ORIGIN/);
  });
});

describe("getAuthConfig", () => {
  const env = {
    GITHUB_APP_CLIENT_ID: "client-id",
    GITHUB_APP_CLIENT_SECRET: "client-secret",
    SESSION_SECRET: "s".repeat(32),
    ALLOWED_GITHUB_USER_IDS: "1",
    APP_ORIGIN: "https://example.com",
  };

  it("names a missing variable without showing any value", () => {
    expect(() => getAuthConfig({ ...env, GITHUB_APP_CLIENT_ID: "" })).toThrow(
      "GITHUB_APP_CLIENT_ID is not set.",
    );
  });

  it("refuses a short session secret", () => {
    expect(() => getAuthConfig({ ...env, SESSION_SECRET: "too-short" })).toThrow(/at least 32/);
  });
});
