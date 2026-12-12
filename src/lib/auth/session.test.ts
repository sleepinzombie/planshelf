/**
 * @file Tests for the lifetime of a session and for deciding whether a session holds a signed-in
 * user.
 */

import { describe, expect, it } from "vitest";

import {
  isSignedInSession,
  MAX_SESSION_AGE_SECONDS,
  SESSION_TTL_SECONDS,
  sessionTtlSeconds,
} from "./session";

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
