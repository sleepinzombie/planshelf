/**
 * @file Tests for the route that signs out, run against a fake GitHub.
 */

import { describe, expect, it, vi } from "vitest";

import { SESSION_COOKIE } from "@/lib/auth/session";
import {
  ORIGIN,
  cookieHeader,
  fetchMock,
  nextCookies,
  revokedTokens,
  setCookieFor,
  signIn,
  tokenNumber,
} from "@/test/sign-in";

import { POST as logout } from "./route";

describe("POST /auth/logout", () => {
  /**
   * Sends a sign-out request.
   * @param jar - The browser's cookies.
   * @param headers - Extra request headers, such as `Origin`.
   * @returns The response.
   */
  const signOut = (jar: Map<string, string>, headers: Record<string, string>) =>
    logout(
      new Request(`${ORIGIN}/auth/logout`, {
        method: "POST",
        headers: { cookie: cookieHeader(jar), ...headers },
      }),
    );

  it("revokes the token, clears the session and lands on the signed-out page", async () => {
    const { jar } = await signIn();
    fetchMock.mockClear();
    const response = await signOut(jar, { origin: ORIGIN });

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/auth/signed-out`);
    expect(nextCookies(response, jar).has(SESSION_COOKIE)).toBe(false);
    expect(revokedTokens()).toEqual([tokenNumber(1)]);
  });

  it("lands on the home page when the public one is on", async () => {
    vi.stubEnv("PUBLIC_SITE", "on");
    const { jar } = await signIn();
    const response = await signOut(jar, { origin: ORIGIN });

    expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
  });

  it("accepts Origin: null only when the browser marks the request same-origin", async () => {
    const { jar } = await signIn();
    const accepted = await signOut(jar, { origin: "null", "sec-fetch-site": "same-origin" });
    const refused = await signOut(jar, { origin: "null", "sec-fetch-site": "cross-site" });

    expect(accepted.status).toBe(303);
    expect(refused.status).toBe(403);
  });

  it.each<Record<string, string>>([
    { origin: "https://evil.example" },
    { origin: "https://evil.example", "sec-fetch-site": "same-origin" },
    {},
  ])("refuses a request with headers %j and keeps the session", async (headers) => {
    const { jar } = await signIn();
    fetchMock.mockClear();
    const response = await signOut(jar, headers);

    expect(response.status).toBe(403);
    expect(setCookieFor(response, SESSION_COOKIE)).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
