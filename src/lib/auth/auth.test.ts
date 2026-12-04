/**
 * @file Tests for the sign-in helpers: `state` and PKCE, `returnTo`, the allowlist and app
 * origin checks, and the session lifetime cap.
 */

import { describe, expect, it } from "vitest";

import { getAuthConfig, parseAllowlist, parseAppOrigin } from "./config";
import { createCodeChallenge, createCodeVerifier, createState, statesMatch } from "./pkce";
import { safeReturnTo } from "./return-to";
import {
  isSignedInSession,
  MAX_SESSION_AGE_SECONDS,
  SESSION_TTL_SECONDS,
  sessionTtlSeconds,
} from "./session";

describe("state and PKCE", () => {
  it("derives the S256 challenge from RFC 7636, appendix B", () => {
    expect(createCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });

  it("creates verifiers and states that are long enough, base64url and different each time", () => {
    for (const create of [createCodeVerifier, createState]) {
      const first = create();
      expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(create()).not.toBe(first);
    }
  });

  it("matches only identical states", () => {
    const state = createState();
    expect(statesMatch(state, state)).toBe(true);
    expect(statesMatch(state, `${state}x`)).toBe(false);
    expect(statesMatch(state, "short")).toBe(false);
    expect(statesMatch(state, null)).toBe(false);
    expect(statesMatch("", "")).toBe(false);
  });
});

describe("safeReturnTo", () => {
  it.each([
    ["/", "/"],
    ["/plans", "/plans"],
    ["/plans/a%20b?status=active#top", "/plans/a%20b?status=active#top"],
  ])("keeps %j", (value, expected) => {
    expect(safeReturnTo(value)).toBe(expected);
  });

  it.each([
    null,
    "",
    "plans",
    "https://evil.example/",
    "//evil.example",
    "/\\evil.example",
    "/\\/evil.example",
    "/ /evil",
    "/\t/evil.example",
    "javascript:alert(1)",
    "/auth/login",
    "/auth",
    "/plans/../auth/callback",
    `/${"a".repeat(2048)}`,
  ])("falls back to / for %j", (value) => {
    expect(safeReturnTo(value)).toBe("/");
  });
});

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

describe("sessionTtlSeconds", () => {
  const signedInAt = Date.UTC(2026, 0, 1);

  it("gives the full 8 hours early in the session", () => {
    expect(sessionTtlSeconds(signedInAt, signedInAt)).toBe(SESSION_TTL_SECONDS);
  });

  it("stops at 7 days from sign-in", () => {
    const oneHourLeft = signedInAt + (MAX_SESSION_AGE_SECONDS - 3600) * 1000;
    expect(sessionTtlSeconds(signedInAt, oneHourLeft)).toBe(3600);
  });

  it("returns 0 once the cap is reached", () => {
    expect(sessionTtlSeconds(signedInAt, signedInAt + MAX_SESSION_AGE_SECONDS * 1000)).toBe(0);
    expect(sessionTtlSeconds(signedInAt, signedInAt + (MAX_SESSION_AGE_SECONDS - 30) * 1000)).toBe(
      0,
    );
  });
});

describe("isSignedInSession", () => {
  it("rejects an empty session and a sign-in record", () => {
    expect(isSignedInSession({})).toBe(false);
    expect(isSignedInSession({ state: "s", verifier: "v", returnTo: "/" } as object)).toBe(false);
  });

  it("accepts a complete session", () => {
    expect(
      isSignedInSession({ userId: 1, login: "someone", accessToken: "token", signedInAt: 0 }),
    ).toBe(true);
  });
});
