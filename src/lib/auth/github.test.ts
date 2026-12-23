/**
 * @file Tests for the GitHub calls sign-in makes, against a fake `fetch`: what each call sends,
 * what it returns, and that a refusal, a response with no token, a broken body, a bad status and a
 * network failure each end as a null or false with a fixed log line that holds no token, code,
 * secret or response body.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AuthConfig } from "./config";
import { authorizeUrl, exchangeCode, fetchUser, refreshTokens, revokeToken } from "./github";

const CONFIG: AuthConfig = {
  clientId: "Iv1.madeUpClientId",
  clientSecret: "madeUpClientSecret",
  sessionSecret: "madeUpSessionSecretOfAtLeast32Characters123",
  allowedUserIds: new Set([1]),
  appOrigin: "https://planshelf.example",
} as AuthConfig;

const CODE = "madeUpAuthorisationCode";
const VERIFIER = "madeUpPkceVerifierValue";
const ACCESS = "ghu_madeUpAccessToken";
const REFRESH = "ghr_madeUpRefreshToken";
const NOW = 1_000_000;

const SECRETS = [CODE, VERIFIER, ACCESS, REFRESH, CONFIG.clientSecret, "madeUpBodyText"];

let fetchMock: ReturnType<typeof vi.fn>;
let errorLog: ReturnType<typeof vi.spyOn>;

/**
 * Makes the fake `fetch` answer once.
 * @param response - The response, or an error to throw.
 */
const answer = (response: Response | Error): void => {
  fetchMock.mockImplementationOnce(async () => {
    if (response instanceof Error) {
      throw response;
    }
    return response;
  });
};

/**
 * Reads what the last call to `fetch` sent.
 * @returns The URL, the options and the parsed JSON body, if any.
 */
const sent = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit];
  return { url, init, body: init.body ? JSON.parse(String(init.body)) : undefined };
};

/**
 * Collects everything written to the error log.
 * @returns The lines, joined.
 */
const logged = (): string => JSON.stringify(errorLog.mock.calls);

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const secret of SECRETS) {
    expect(logged(), `a log line holds ${secret}`).not.toContain(secret);
  }
});

describe("authorizeUrl", () => {
  it("sends the app, the callback, the state and an S256 challenge, and allows no sign-up", () => {
    const url = new URL(authorizeUrl(CONFIG, { state: "s1", codeChallenge: "c1" }));
    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: CONFIG.clientId,
      redirect_uri: "https://planshelf.example/auth/callback",
      state: "s1",
      code_challenge: "c1",
      code_challenge_method: "S256",
      allow_signup: "false",
    });
  });
});

describe("exchangeCode", () => {
  it("posts the code, the verifier and the client's credentials, and returns the tokens", async () => {
    answer(
      Response.json({
        access_token: ACCESS,
        expires_in: 28800,
        refresh_token: REFRESH,
        refresh_token_expires_in: 15811200,
      }),
    );
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toEqual({
      accessToken: ACCESS,
      accessTokenExpiresAt: NOW + 28800 * 1000,
      refreshToken: REFRESH,
      refreshTokenExpiresAt: NOW + 15811200 * 1000,
    });
    const { url, init, body } = sent();
    expect(url).toBe("https://github.com/login/oauth/access_token");
    expect(init.method).toBe("POST");
    expect(init.cache).toBe("no-store");
    expect(body).toEqual({
      client_id: CONFIG.clientId,
      client_secret: CONFIG.clientSecret,
      code: CODE,
      redirect_uri: "https://planshelf.example/auth/callback",
      code_verifier: VERIFIER,
    });
  });

  it("leaves out the expiries and the refresh token when GitHub sends none", async () => {
    answer(Response.json({ access_token: ACCESS }));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toEqual({
      accessToken: ACCESS,
      accessTokenExpiresAt: undefined,
      refreshToken: undefined,
      refreshTokenExpiresAt: undefined,
    });
  });

  it("returns null and logs only GitHub's error code when it refuses with a 200", async () => {
    answer(Response.json({ error: "bad_verification_code", error_description: "madeUpBodyText" }));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith(
      "Sign-in: token exchange failed (bad_verification_code).",
    );
  });

  it.each([
    ["an error that is not a plain code", { error: "Bad Code <script>madeUpBodyText" }],
    ["no error and no token", {}],
    ["an empty token", { access_token: "" }],
    ["a token that is not text", { access_token: 12345 }],
  ])("returns null for %s, and logs nothing from the body", async (_name, body) => {
    answer(Response.json(body));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token exchange failed (unknown).");
  });

  it("returns null and logs the status for an error status", async () => {
    answer(new Response("madeUpBodyText", { status: 503 }));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token exchange failed (503).");
  });

  it("returns null for a body that is not JSON", async () => {
    answer(new Response("madeUpBodyText", { status: 200 }));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token exchange failed.");
  });

  it("returns null when the network fails, without the error's message", async () => {
    answer(new Error(`connect failed for ${CODE} ${CONFIG.clientSecret}`));
    await expect(exchangeCode(CONFIG, CODE, VERIFIER, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token exchange failed.");
  });

  it("ignores an expiry that is zero, negative or not a number", async () => {
    answer(
      Response.json({ access_token: ACCESS, expires_in: 0, refresh_token_expires_in: "soon" }),
    );
    const tokens = await exchangeCode(CONFIG, CODE, VERIFIER, NOW);
    expect(tokens?.accessTokenExpiresAt).toBeUndefined();
    expect(tokens?.refreshTokenExpiresAt).toBeUndefined();
  });
});

describe("refreshTokens", () => {
  it("posts the refresh grant, with no code or verifier, and returns the new tokens", async () => {
    answer(Response.json({ access_token: ACCESS, expires_in: 60, refresh_token: "ghr_next" }));
    await expect(refreshTokens(CONFIG, REFRESH, NOW)).resolves.toMatchObject({
      accessToken: ACCESS,
      accessTokenExpiresAt: NOW + 60_000,
      refreshToken: "ghr_next",
    });
    expect(sent().body).toEqual({
      client_id: CONFIG.clientId,
      client_secret: CONFIG.clientSecret,
      grant_type: "refresh_token",
      refresh_token: REFRESH,
    });
  });

  it("returns null and names the refresh in the log when GitHub refuses it", async () => {
    answer(Response.json({ error: "bad_refresh_token" }));
    await expect(refreshTokens(CONFIG, REFRESH, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token refresh failed (bad_refresh_token).");
  });

  it("returns null when the network fails", async () => {
    answer(new Error(REFRESH));
    await expect(refreshTokens(CONFIG, REFRESH, NOW)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token refresh failed.");
  });
});

describe("fetchUser", () => {
  it("asks for the user with the token as a bearer and returns the id and login", async () => {
    answer(Response.json({ id: 1001, login: "example-user", email: "a@example.test" }));
    await expect(fetchUser(ACCESS)).resolves.toEqual({ id: 1001, login: "example-user" });
    const { url, init } = sent();
    expect(url).toBe("https://api.github.com/user");
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${ACCESS}`);
  });

  it.each([
    ["an id that is not a number", { id: "1001", login: "x" }],
    ["an id that is not an integer", { id: 1.5, login: "x" }],
    ["an id too large to be exact", { id: 2 ** 60, login: "x" }],
    ["a login that is not text", { id: 1, login: 5 }],
    ["no fields", {}],
  ])("returns null for %s", async (_name, body) => {
    answer(Response.json(body));
    await expect(fetchUser(ACCESS)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith(
      "Sign-in: reading the user failed (unexpected response).",
    );
  });

  it("returns null and logs the status when GitHub refuses the token", async () => {
    answer(new Response(null, { status: 401 }));
    await expect(fetchUser(ACCESS)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: reading the user failed (401).");
  });

  it("returns null when the network fails, without the token in the log", async () => {
    answer(new Error(`failed with ${ACCESS}`));
    await expect(fetchUser(ACCESS)).resolves.toBeNull();
    expect(errorLog).toHaveBeenCalledWith("Sign-in: reading the user failed.");
  });
});

describe("revokeToken", () => {
  it("sends the token to the app's own address with Basic credentials, and is true on 204", async () => {
    answer(new Response(null, { status: 204 }));
    await expect(revokeToken(CONFIG, ACCESS)).resolves.toBe(true);
    const { url, init, body } = sent();
    expect(url).toBe(
      `https://api.github.com/applications/${encodeURIComponent(CONFIG.clientId)}/token`,
    );
    expect(init.method).toBe("DELETE");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from(`${CONFIG.clientId}:${CONFIG.clientSecret}`).toString("base64")}`,
    );
    expect(body).toEqual({ access_token: ACCESS });
  });

  it("counts a token GitHub no longer knows (404) as revoked", async () => {
    answer(new Response(null, { status: 404 }));
    await expect(revokeToken(CONFIG, ACCESS)).resolves.toBe(true);
  });

  it("is false, with the status logged, for any other answer", async () => {
    answer(new Response(null, { status: 422 }));
    await expect(revokeToken(CONFIG, ACCESS)).resolves.toBe(false);
    expect(errorLog).toHaveBeenCalledWith("Sign-in: revoking the token failed (422).");
  });

  it("is false when the network fails", async () => {
    answer(new Error(ACCESS));
    await expect(revokeToken(CONFIG, ACCESS)).resolves.toBe(false);
    expect(errorLog).toHaveBeenCalledWith("Sign-in: revoking the token failed.");
  });
});
