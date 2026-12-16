/**
 * @file Tests for the response headers that are sent on every response and do not change from one
 * request to the next.
 */

import { describe, expect, it } from "vitest";

import { SECURITY_HEADERS } from "./headers";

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
