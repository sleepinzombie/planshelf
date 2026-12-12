/**
 * @file Tests for the route GitHub sends the browser back to after authorisation, run against a
 * fake GitHub.
 */

import { describe, expect, it } from "vitest";

import { createCodeChallenge } from "@/lib/auth/pkce";
import { LOGIN_COOKIE, SESSION_COOKIE } from "@/lib/auth/session";
import {
  ORIGIN,
  OTHER_ID,
  callsTo,
  errorLog,
  fetchMock,
  github,
  nextCookies,
  returnFromGitHub,
  revokedTokens,
  setCookieFor,
  signIn,
  startLogin,
  tokenNumber,
} from "@/test/sign-in";

describe("GET /auth/callback", () => {
  it("signs in an allowlisted user and returns them to where they started", async () => {
    const { authorize, jar } = await startLogin("/plans?status=active");
    const response = await returnFromGitHub(jar, {
      code: "made-up-code",
      state: authorize.searchParams.get("state") ?? "",
    });

    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/plans?status=active`);

    // The token exchange proves possession of the verifier behind the challenge.
    const [, init] = callsTo("https://github.com/login/oauth/access_token")[0] ?? [];
    const body = JSON.parse(String(init?.body));
    expect(body.code).toBe("made-up-code");
    expect(body.redirect_uri).toBe(`${ORIGIN}/auth/callback`);
    expect(createCodeChallenge(body.code_verifier)).toBe(
      authorize.searchParams.get("code_challenge"),
    );

    const session = setCookieFor(response, SESSION_COOKIE) ?? "";
    expect(session).toMatch(/HttpOnly/i);
    expect(session).toMatch(/Secure/i);
    expect(session).toMatch(/SameSite=Lax/i);
    expect(session).toMatch(/Max-Age=28740/i);
    expect(response.headers.getSetCookie().join("\n")).not.toMatch(/gh[ur]_/);

    const after = nextCookies(response, jar);
    expect(after.has(SESSION_COOKIE)).toBe(true);
    expect(after.has(LOGIN_COOKIE)).toBe(false);
  });

  it("returns to / when returnTo pointed off the site", async () => {
    const { authorize, jar } = await startLogin("//evil.example/path");
    const response = await returnFromGitHub(jar, {
      code: "made-up-code",
      state: authorize.searchParams.get("state") ?? "",
    });
    expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
  });

  it("refuses a state that does not match, without calling GitHub", async () => {
    const { jar } = await startLogin();
    const response = await returnFromGitHub(jar, { code: "made-up-code", state: "forged" });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(nextCookies(response, jar).has(SESSION_COOKIE)).toBe(false);
  });

  it("refuses a callback with no sign-in in progress", async () => {
    const response = await returnFromGitHub(new Map(), { code: "made-up-code", state: "anything" });

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not sign out an existing session when a forged callback arrives", async () => {
    const { jar } = await signIn();
    const response = await returnFromGitHub(jar, { code: "made-up-code", state: "forged" });

    expect(response.status).toBe(400);
    expect(setCookieFor(response, SESSION_COOKIE)).toBeUndefined();
  });

  it("refuses a code GitHub rejects", async () => {
    github.tokenResponse = { error: "bad_verification_code" };
    const { response } = await signIn();

    expect(response.status).toBe(502);
    expect(setCookieFor(response, SESSION_COOKIE)).toBeUndefined();
    expect(errorLog).toHaveBeenCalledWith(expect.stringContaining("bad_verification_code"));
  });

  it("gives an account outside the allowlist a 403, revokes its token and leaves no session", async () => {
    const before = await signIn();
    github.user = { id: OTHER_ID, login: "someone-else" };
    const { authorize, jar } = await startLogin();
    const response = await returnFromGitHub(new Map([...before.jar, ...jar]), {
      code: "made-up-code",
      state: authorize.searchParams.get("state") ?? "",
    });

    expect(response.status).toBe(403);
    expect(nextCookies(response, before.jar).has(SESSION_COOKIE)).toBe(false);

    // Both the refused account's new token and the session it replaced are revoked.
    expect(revokedTokens().sort()).toEqual([tokenNumber(1), tokenNumber(2)]);
    const [url, init] = callsTo("https://api.github.com/applications/")[0] ?? [];
    expect(String(url)).toBe("https://api.github.com/applications/made-up-client-id/token");
    expect(init?.method).toBe("DELETE");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      `Basic ${Buffer.from("made-up-client-id:made-up-client-secret").toString("base64")}`,
    );
  });

  it("revokes the previous token when an allowlisted user signs in again", async () => {
    const before = await signIn();
    const { authorize, jar } = await startLogin();
    const response = await returnFromGitHub(new Map([...before.jar, ...jar]), {
      code: "made-up-code",
      state: authorize.searchParams.get("state") ?? "",
    });

    expect(response.status).toBe(303);
    expect(revokedTokens()).toEqual([tokenNumber(1)]);
  });
});
