/**
 * @file Tests for the random `state` value and the PKCE verifier and challenge of sign-in.
 */

import { describe, expect, it } from "vitest";

import { createCodeChallenge, createCodeVerifier, createState, statesMatch } from "./pkce";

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
