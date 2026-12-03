/**
 * @file Tests for the Content Security Policy and the headers sent on every response.
 */

import { describe, expect, it } from "vitest";

import { contentSecurityPolicy, createNonce } from "./csp";
import { SECURITY_HEADERS } from "./headers";

describe("createNonce", () => {
  it("returns a fresh base64 value of 16 random bytes every time", () => {
    const nonces = Array.from({ length: 50 }, createNonce);

    expect(new Set(nonces).size).toBe(50);
    expect(nonces.every((nonce) => /^[A-Za-z0-9+/]{22}==$/.test(nonce))).toBe(true);
  });
});

describe("contentSecurityPolicy", () => {
  it("allows only the request's own nonced scripts and styles, and closes the risky directives", () => {
    const directives = contentSecurityPolicy("abc123==", false).split("; ");

    expect(directives).toContain("script-src 'self' 'nonce-abc123==' 'strict-dynamic'");
    expect(directives).toContain("style-src 'self' 'nonce-abc123=='");
    expect(directives).toEqual(
      expect.arrayContaining([
        "default-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
      ]),
    );
    expect(directives.join(";")).not.toMatch(/unsafe-inline|unsafe-eval/);
  });

  it("lets the dev server use eval, inline styles and plain HTTP, and nothing else changes", () => {
    const production = contentSecurityPolicy("n", false).split("; ");
    const development = contentSecurityPolicy("n", true).split("; ");
    /**
     * Whether a directive is one that dev and production are meant to share.
     * @param directive - One directive of the policy.
     * @returns Whether it is shared.
     */
    const shared = (directive: string) =>
      !/^(script-src|style-src|upgrade-insecure-requests)/.test(directive);

    expect(development).toContain("script-src 'self' 'nonce-n' 'strict-dynamic' 'unsafe-eval'");
    expect(development).toContain("style-src 'self' 'unsafe-inline'");
    expect(development).not.toContain("upgrade-insecure-requests");
    expect(development.filter(shared)).toEqual(production.filter(shared));
  });
});

describe("SECURITY_HEADERS", () => {
  it("has no header twice, and the Permissions-Policy switches features off for everyone", () => {
    const keys = SECURITY_HEADERS.map((header) => header.key.toLowerCase());
    const permissions =
      SECURITY_HEADERS.find((header) => header.key === "Permissions-Policy")?.value ?? "";

    expect(new Set(keys).size).toBe(keys.length);
    for (const feature of permissions.split(", ")) {
      expect(feature).toMatch(/^[a-z-]+=\(\)$/);
    }
  });
});
