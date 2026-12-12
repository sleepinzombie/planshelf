/**
 * @file Tests for the route that starts sign-in with GitHub, run against a fake GitHub.
 */

import { describe, expect, it } from "vitest";

import { LOGIN_COOKIE } from "@/lib/auth/session";
import { ORIGIN, setCookieFor, startLogin } from "@/test/sign-in";

describe("GET /auth/login", () => {
  it("redirects to GitHub with state and an S256 challenge, and seals the verifier in a cookie", async () => {
    const { response, authorize } = await startLogin("/plans");

    expect(response.status).toBe(303);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(authorize.origin + authorize.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(authorize.searchParams.get("client_id")).toBe("made-up-client-id");
    expect(authorize.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/auth/callback`);
    expect(authorize.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorize.searchParams.get("code_challenge")).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(authorize.searchParams.get("state")).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const cookie = setCookieFor(response, LOGIN_COOKIE) ?? "";
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).toMatch(/Max-Age=540/i);
    // The cookie is sealed, so neither the state nor anything else readable is in it.
    expect(cookie).not.toContain(authorize.searchParams.get("state"));
  });
});
