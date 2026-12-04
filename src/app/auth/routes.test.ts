/**
 * @file Tests for the sign-in, callback and sign-out routes, run against a fake GitHub.
 *
 * Cookies are carried from one response to the next request the way a browser would, so the
 * tests exercise the real sealed cookies rather than stand-ins.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createCodeChallenge } from "@/lib/auth/pkce";
import { LOGIN_COOKIE, SESSION_COOKIE } from "@/lib/auth/session";

import { GET as callback } from "./callback/route";
import { GET as login } from "./login/route";
import { POST as logout } from "./logout/route";

const ORIGIN = "https://planshelf.example";
const ALLOWED_ID = 1001;
const OTHER_ID = 2002;
const ACCESS_TOKEN = "ghu_madeUpAccessToken";
const REFRESH_TOKEN = "ghr_madeUpRefreshToken";

/**
 * The access token the fake GitHub issues on its nth exchange.
 * @param n - Which exchange, counting from 1.
 * @returns The made-up token.
 */
const tokenNumber = (n: number) => `${ACCESS_TOKEN}${n}`;

/** What the fake GitHub answers, changed per test. */
type FakeGitHub = {
  tokenResponse: Record<string, unknown>;
  user: { id: number; login: string } | null;
};

let github: FakeGitHub;
// Each token exchange issues a new access token, numbered from 1, so tests can tell them apart.
let issued = 0;
let fetchMock: ReturnType<typeof vi.fn>;
let errorLog: ReturnType<typeof vi.spyOn>;

/**
 * Answers the GitHub endpoints sign-in calls, according to {@link github}.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake response.
 */
const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  if (url === "https://github.com/login/oauth/access_token") {
    if (typeof github.tokenResponse.access_token !== "string") {
      return Response.json(github.tokenResponse);
    }
    issued += 1;
    return Response.json({ ...github.tokenResponse, access_token: tokenNumber(issued) });
  }
  if (url === "https://api.github.com/user") {
    return github.user ? Response.json(github.user) : new Response(null, { status: 401 });
  }
  if (url.startsWith("https://api.github.com/applications/") && init?.method === "DELETE") {
    return new Response(null, { status: 204 });
  }
  return new Response(null, { status: 404 });
};

/**
 * Turns a response's `Set-Cookie` headers into a `Cookie` header, dropping cleared cookies, the
 * way a browser would.
 * @param response - A response from one of the routes.
 * @param previous - The cookies the browser already had.
 * @returns The cookies to send on the next request.
 */
const nextCookies = (response: Response, previous = new Map<string, string>()) => {
  const jar = new Map(previous);
  for (const header of response.headers.getSetCookie()) {
    const [pair = ""] = header.split(";");
    const name = pair.slice(0, pair.indexOf("="));
    const value = pair.slice(pair.indexOf("=") + 1);
    if (/max-age=0/i.test(header) || value === "") {
      jar.delete(name);
    } else {
      jar.set(name, value);
    }
  }
  return jar;
};

/**
 * Builds a `Cookie` header from a jar.
 * @param jar - Cookie names and values.
 * @returns The header value.
 */
const cookieHeader = (jar: Map<string, string>) =>
  [...jar].map(([name, value]) => `${name}=${value}`).join("; ");

/**
 * Finds the `Set-Cookie` header for one cookie.
 * @param response - A response from one of the routes.
 * @param name - The cookie name.
 * @returns The header, or undefined.
 */
const setCookieFor = (response: Response, name: string) =>
  response.headers.getSetCookie().find((header) => header.startsWith(`${name}=`));

/**
 * Starts sign-in and returns what GitHub would see and what the browser keeps.
 * @param returnTo - The `returnTo` query parameter, if any.
 * @returns The login response, the authorisation URL and the browser's cookies.
 */
const startLogin = async (returnTo?: string) => {
  const url = new URL(`${ORIGIN}/auth/login`);
  if (returnTo !== undefined) {
    url.searchParams.set("returnTo", returnTo);
  }
  const response = await login(new Request(url));
  const authorize = new URL(response.headers.get("location") ?? "");
  return { response, authorize, jar: nextCookies(response) };
};

/**
 * Sends GitHub's redirect back to the callback.
 * @param jar - The browser's cookies.
 * @param params - The query parameters GitHub adds.
 * @returns The callback response.
 */
const returnFromGitHub = (jar: Map<string, string>, params: Record<string, string>) =>
  callback(
    new Request(`${ORIGIN}/auth/callback?${new URLSearchParams(params)}`, {
      headers: { cookie: cookieHeader(jar) },
    }),
  );

/**
 * Runs a whole successful sign-in.
 * @returns The callback response and the browser's cookies afterwards.
 */
const signIn = async () => {
  const { authorize, jar } = await startLogin();
  const response = await returnFromGitHub(jar, {
    code: "made-up-code",
    state: authorize.searchParams.get("state") ?? "",
  });
  return { response, jar: nextCookies(response, jar) };
};

/**
 * The tokens sign-in asked GitHub to revoke, in order.
 * @returns The revoked access tokens.
 */
const revokedTokens = () =>
  callsTo("https://api.github.com/applications/").map(
    ([, init]) => JSON.parse(String(init?.body)).access_token,
  );

/**
 * The calls made to one GitHub endpoint.
 * @param prefix - Start of the endpoint URL.
 * @returns The matching `fetch` calls.
 */
const callsTo = (prefix: string) =>
  fetchMock.mock.calls.filter(([input]) => String(input).startsWith(prefix));

beforeEach(() => {
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "made-up-client-id");
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "made-up-client-secret");
  vi.stubEnv("SESSION_SECRET", "a-made-up-session-secret-that-is-long-enough");
  vi.stubEnv("ALLOWED_GITHUB_USER_IDS", String(ALLOWED_ID));
  vi.stubEnv("APP_ORIGIN", ORIGIN);
  github = {
    tokenResponse: {
      access_token: ACCESS_TOKEN,
      expires_in: 28800,
      refresh_token: REFRESH_TOKEN,
      refresh_token_expires_in: 15897600,
      token_type: "bearer",
      scope: "",
    },
    user: { id: ALLOWED_ID, login: "allowed-user" },
  };
  issued = 0;
  fetchMock = vi.fn(fakeFetch);
  vi.stubGlobal("fetch", fetchMock);
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  // No log line may ever contain a token.
  for (const args of errorLog.mock.calls) {
    expect(args.join(" ")).not.toMatch(/gh[ur]_/);
  }
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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
