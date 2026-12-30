/**
 * @file Tests for the request gate and for `requireUser()`, run against a fake GitHub.
 *
 * Sessions are sealed directly with iron-session, so each test can start from exactly the
 * session it needs: fresh, about to expire, near the 7-day cap, or for someone outside the
 * allowlist.
 */

import { sealData, unsealData } from "iron-session";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { REFRESH_MARGIN_MS } from "@/lib/auth/gate";
import {
  MAX_SESSION_AGE_SECONDS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  type SessionData,
} from "@/lib/auth/session";

import { config, proxy } from "./proxy";

const fakeNext = vi.hoisted(() => {
  /** The session cookie the fake `cookies()` returns, set per test. */
  const state = { sessionCookie: undefined as string | undefined };

  /**
   * Stands in for `cookies()` from `next/headers`, holding only the session cookie. Like the
   * real store in a page, it refuses writes.
   * @returns The read-only cookie store.
   */
  const cookies = async () => ({
    /**
     * Reads a cookie.
     * @param name - The cookie name.
     * @returns The cookie, or undefined.
     */
    get: (name: string) =>
      name === "__Host-planshelf-session" && state.sessionCookie !== undefined
        ? { name, value: state.sessionCookie }
        : undefined,
    /**
     * Refuses to write, as pages cannot set cookies.
     * @throws {Error} Always.
     */
    set: (): never => {
      throw new Error("Pages cannot set cookies.");
    },
  });

  /**
   * Stands in for `redirect()` from `next/navigation`, which also ends rendering by throwing.
   * @param url - Where to redirect.
   * @throws {Error} Always, naming the URL.
   */
  const redirect = (url: string): never => {
    throw new Error(`redirect:${url}`);
  };

  return { state, cookies, redirect };
});

vi.mock("next/headers", () => ({ cookies: fakeNext.cookies }));
vi.mock("next/navigation", () => ({ redirect: fakeNext.redirect }));
const cookieStore = fakeNext.state;

const ORIGIN = "https://planshelf.example";
const SECRET = "a-made-up-session-secret-that-is-long-enough";
const ALLOWED_ID = 1001;
const OTHER_ID = 2002;
const HOUR_MS = 60 * 60 * 1000;

let fetchMock: ReturnType<typeof vi.fn>;
let errorLog: ReturnType<typeof vi.spyOn>;
// What the fake GitHub's token endpoint answers to a refresh, changed per test.
let refreshResponse: Record<string, unknown>;

/**
 * Answers the GitHub endpoints the gate calls.
 * @param input - The requested URL.
 * @param init - The request options.
 * @returns The fake response.
 */
const fakeFetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = String(input);
  if (url === "https://github.com/login/oauth/access_token") {
    return Response.json(refreshResponse);
  }
  if (url.startsWith("https://api.github.com/applications/") && init?.method === "DELETE") {
    return new Response(null, { status: 204 });
  }
  return new Response(null, { status: 404 });
};

/**
 * A complete session for the allowlisted user, signed in an hour ago with a fresh token.
 * @param overrides - Fields to change.
 * @returns The session data.
 */
const session = (overrides: Partial<SessionData> = {}): SessionData => {
  const now = Date.now();
  return {
    userId: ALLOWED_ID,
    login: "allowed-user",
    accessToken: "ghu_madeUpAccessToken",
    accessTokenExpiresAt: now + 7 * HOUR_MS,
    refreshToken: "ghr_madeUpRefreshToken",
    refreshTokenExpiresAt: now + 180 * 24 * HOUR_MS,
    signedInAt: now - HOUR_MS,
    ...overrides,
  };
};

/**
 * Seals a session the way the callback does.
 * @param data - The session data.
 * @returns The sealed cookie value.
 */
const seal = (data: Partial<SessionData>) =>
  sealData(data, { password: SECRET, ttl: SESSION_TTL_SECONDS });

/**
 * Sends a request through the gate.
 * @param path - Path and query string.
 * @param sealed - The sealed session cookie, if the browser has one.
 * @param method - The request's method.
 * @returns The gate's response.
 */
const gate = (path: string, sealed?: string, method = "GET") =>
  proxy(
    new NextRequest(`${ORIGIN}${path}`, {
      method,
      headers: sealed === undefined ? {} : { cookie: `${SESSION_COOKIE}=${sealed}` },
    }),
  );

/**
 * Finds the `Set-Cookie` header for the session cookie.
 * @param response - A response from the gate.
 * @returns The header, or undefined.
 */
const sessionSetCookie = (response: Response) =>
  response.headers.getSetCookie().find((header) => header.startsWith(`${SESSION_COOKIE}=`));

/**
 * Whether the response clears the session cookie.
 * @param response - A response from the gate.
 * @returns Whether it does.
 */
const clearsSession = (response: Response) => /Max-Age=0/i.test(sessionSetCookie(response) ?? "");

/**
 * The calls made to one GitHub endpoint.
 * @param prefix - Start of the endpoint URL.
 * @returns The matching `fetch` calls.
 */
const callsTo = (prefix: string) =>
  fetchMock.mock.calls.filter(([input]) => String(input).startsWith(prefix));

/**
 * The access tokens the gate asked GitHub to revoke, in order.
 * @returns The revoked tokens.
 */
const revokedTokens = () =>
  callsTo("https://api.github.com/applications/").map(
    ([, init]) => JSON.parse(String(init?.body)).access_token,
  );

beforeEach(() => {
  vi.stubEnv("GITHUB_APP_CLIENT_ID", "made-up-client-id");
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", "made-up-client-secret");
  vi.stubEnv("SESSION_SECRET", SECRET);
  vi.stubEnv("ALLOWED_GITHUB_USER_IDS", String(ALLOWED_ID));
  vi.stubEnv("APP_ORIGIN", ORIGIN);
  refreshResponse = {
    access_token: "ghu_madeUpRefreshedToken",
    expires_in: 28800,
    refresh_token: "ghr_madeUpNewRefreshToken",
    refresh_token_expires_in: 15897600,
    token_type: "bearer",
    scope: "",
  };
  fetchMock = vi.fn(fakeFetch);
  vi.stubGlobal("fetch", fetchMock);
  errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
  cookieStore.sessionCookie = undefined;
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

describe("which paths go through the proxy", () => {
  it.each([
    "/",
    "/plans/some-plan",
    "/api/anything",
    "/auth",
    "/auth/login",
    "/auth/callback?code=x",
    "/auth/signed-out",
    "/authors",
    "/favicon.ico.html",
    "/robots.txt/x",
    "/_next/data/build/index.json",
  ])("runs it for %s", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });

  it.each([
    "/_next/static/chunks/app.js",
    "/_next/image?url=%2Fx.png&w=64&q=75",
    "/favicon.ico",
    "/robots.txt",
  ])("leaves %s alone", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
  });
});

describe("images from the repository", () => {
  it("get a policy of their own, with no nonce and no scripts, on every kind of response", async () => {
    const sealed = await seal(session());
    const responses = [
      await gate("/api/files/assets/a.svg"),
      await gate("/api/files/assets/a.svg", sealed),
      await gate("/api/files/assets/a.svg", await seal(session({ userId: OTHER_ID }))),
    ];

    expect(responses.map((response) => response.status)).toEqual([401, 200, 403]);
    for (const response of responses) {
      const policy = response.headers.get("content-security-policy") ?? "";
      expect(policy).toBe(
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
      );
    }
  });

  it("are refused without a session, and other pages keep the page policy", async () => {
    expect((await gate("/api/files/assets/a.svg")).status).toBe(401);
    expect((await gate("/api/files/assets/a.svg")).headers.get("location")).toBeNull();

    const page = (await gate("/entries")).headers.get("content-security-policy") ?? "";
    expect(page).toContain("strict-dynamic");
    expect(page).not.toContain("sandbox");
  });
});

describe("sign-in under /auth/", () => {
  it("is let through without a session, and without reading the configuration", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    const response = await gate("/auth/login");

    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops at the gate when the path only starts like it", async () => {
    expect((await gate("/authors")).status).toBe(303);
    expect((await gate("/auth")).status).toBe(303);
  });
});

describe("the Content Security Policy", () => {
  /**
   * Pulls the nonce out of a response's policy.
   * @param response - A response from the proxy.
   * @returns The nonce.
   */
  const nonceFrom = (response: Response) =>
    /'nonce-([^']+)'/.exec(response.headers.get("content-security-policy") ?? "")?.[1];

  it("goes on every kind of response, with a new nonce each time", async () => {
    const sealed = await seal(session());
    const responses = [
      await gate("/"),
      await gate("/api/anything"),
      await gate("/auth/signed-out"),
      await gate("/plans", sealed),
      await gate("/", await seal(session({ userId: OTHER_ID }))),
    ];

    expect(responses.map((response) => response.status)).toEqual([303, 401, 200, 200, 403]);
    const nonces = responses.map(nonceFrom);
    expect(nonces.every((nonce) => nonce && nonce.length >= 22)).toBe(true);
    expect(new Set(nonces).size).toBe(responses.length);
  });

  it("is handed to the page on the request, so Next.js can put the nonce on its scripts", async () => {
    const response = await gate("/plans", await seal(session()));

    expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(
      response.headers.get("content-security-policy"),
    );
  });
});

describe("the public home page", () => {
  /**
   * Where a response was rewritten to.
   * @param response - A response from the gate.
   * @returns The path, or null when it was not rewritten.
   */
  const rewrittenTo = (response: Response) => {
    const target = response.headers.get("x-middleware-rewrite");
    return target === null ? null : new URL(target).pathname;
  };

  beforeEach(() => {
    vi.stubEnv("PUBLIC_SITE", "on");
  });

  it.each(["GET", "HEAD"])(
    "answers a stranger's %s of / with it, at the same address",
    async (method) => {
      const response = await gate("/", undefined, method);

      expect(response.status).toBe(200);
      expect(rewrittenTo(response)).toBe("/welcome");
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-robots-tag")).toBe("index, follow");
      expect(response.headers.get("x-middleware-request-content-security-policy")).toBe(
        response.headers.get("content-security-policy"),
      );
    },
  );

  it("still clears a cookie that does not unseal", async () => {
    const response = await gate("/", "not-a-real-seal");

    expect(rewrittenTo(response)).toBe("/welcome");
    expect(clearsSession(response)).toBe(true);
  });

  it("leaves a signed-in user on the dashboard, and refuses someone outside the allowlist", async () => {
    const signedIn = await gate("/", await seal(session()));
    const outsider = await gate("/", await seal(session({ userId: OTHER_ID })));

    expect(rewrittenTo(signedIn)).toBeNull();
    expect(signedIn.headers.get("x-middleware-next")).toBe("1");
    expect(outsider.status).toBe(403);
    expect(rewrittenTo(outsider)).toBeNull();
  });

  it.each([
    ["/entries", "GET", 303],
    ["/api/head", "GET", 401],
    ["/", "POST", 303],
  ])("opens nothing else: %s by %s still answers %i", async (path, method, status) => {
    const response = await gate(path, undefined, method);

    expect(response.status).toBe(status);
    expect(rewrittenTo(response)).toBeNull();
  });

  it.each(["", "off", "true", "ON"])("is off when PUBLIC_SITE is %j", async (value) => {
    vi.stubEnv("PUBLIC_SITE", value);

    expect((await gate("/")).status).toBe(303);
  });

  it.each(["on", "off"])("has one address, so /welcome goes to / with it %s", async (value) => {
    vi.stubEnv("PUBLIC_SITE", value);
    const responses = [await gate("/welcome"), await gate("/welcome", await seal(session()))];

    for (const response of responses) {
      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
    }
  });
});

describe("the request gate", () => {
  it("sends an anonymous page request to sign-in, keeping where it was going", async () => {
    const response = await gate("/plans/some-plan?status=active");

    expect(response.status).toBe(303);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.origin + location.pathname).toBe(`${ORIGIN}/auth/login`);
    expect(location.searchParams.get("returnTo")).toBe("/plans/some-plan?status=active");
    expect(await response.text()).toBe("");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers an anonymous API request with 401", async () => {
    const response = await gate("/api/plans");

    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("location")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears a cookie that does not unseal and treats the request as anonymous", async () => {
    const response = await gate("/", "not-a-real-seal");

    expect(response.status).toBe(303);
    expect(clearsSession(response)).toBe(true);
  });

  it("refuses a user outside the allowlist with 403 and ends their session", async () => {
    const response = await gate("/", await seal(session({ userId: OTHER_ID })));

    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(clearsSession(response)).toBe(true);
    expect(revokedTokens()).toEqual(["ghu_madeUpAccessToken"]);
  });

  it("lets an allowlisted user with a fresh token through without touching GitHub", async () => {
    const response = await gate("/plans", await seal(session()));

    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(sessionSetCookie(response)).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("refreshes a token close to expiry and hands the new session to the page", async () => {
    const before = session({ accessTokenExpiresAt: Date.now() + REFRESH_MARGIN_MS - 1000 });
    const response = await gate("/plans", await seal(before));

    expect(response.headers.get("x-middleware-next")).toBe("1");

    const [, init] = callsTo("https://github.com/login/oauth/access_token")[0] ?? [];
    const body = JSON.parse(String(init?.body));
    expect(body.grant_type).toBe("refresh_token");
    expect(body.refresh_token).toBe("ghr_madeUpRefreshToken");
    expect(body.client_secret).toBe("made-up-client-secret");

    const cookie = sessionSetCookie(response) ?? "";
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(new RegExp(`Max-Age=${SESSION_TTL_SECONDS - 60}`, "i"));
    const sealed = cookie.slice(cookie.indexOf("=") + 1, cookie.indexOf(";"));
    const after = await unsealData<SessionData>(sealed, { password: SECRET });
    expect(after.accessToken).toBe("ghu_madeUpRefreshedToken");
    expect(after.refreshToken).toBe("ghr_madeUpNewRefreshToken");
    expect(after.accessTokenExpiresAt).toBeGreaterThan(Date.now() + 7 * HOUR_MS);
    // Refreshing never moves the 7-day cap.
    expect(after.signedInAt).toBe(before.signedInAt);

    // The page rendering this request reads the new session, not the one the browser sent.
    expect(response.headers.get("x-middleware-request-cookie")).toContain(sealed);
    // The old token may still be in use by requests in flight, so it is left to expire.
    expect(revokedTokens()).toEqual([]);
  });

  it("re-seals a refreshed session only up to the 7-day cap", async () => {
    const now = Date.now();
    const response = await gate(
      "/",
      await seal(
        session({
          signedInAt: now - MAX_SESSION_AGE_SECONDS * 1000 + HOUR_MS,
          accessTokenExpiresAt: now + 60_000,
        }),
      ),
    );

    expect(response.headers.get("x-middleware-next")).toBe("1");
    const maxAge = Number(/Max-Age=(\d+)/i.exec(sessionSetCookie(response) ?? "")?.[1]);
    expect(maxAge).toBeGreaterThan(3600 - 70);
    expect(maxAge).toBeLessThanOrEqual(3600 - 60);
  });

  it("ends the session when GitHub refuses the refresh", async () => {
    refreshResponse = { error: "bad_refresh_token" };
    const response = await gate(
      "/plans",
      await seal(session({ accessTokenExpiresAt: Date.now() + 60_000 })),
    );

    expect(response.status).toBe(303);
    expect(new URL(response.headers.get("location") ?? "").pathname).toBe("/auth/login");
    expect(clearsSession(response)).toBe(true);
    expect(revokedTokens()).toEqual(["ghu_madeUpAccessToken"]);
    expect(errorLog).toHaveBeenCalledWith("Sign-in: token refresh failed (bad_refresh_token).");
  });

  it("ends the session without asking GitHub when the refresh token has expired", async () => {
    const now = Date.now();
    const response = await gate(
      "/api/plans",
      await seal(session({ accessTokenExpiresAt: now + 60_000, refreshTokenExpiresAt: now - 1 })),
    );

    expect(response.status).toBe(401);
    expect(clearsSession(response)).toBe(true);
    expect(callsTo("https://github.com/login/oauth/access_token")).toEqual([]);
  });

  it("ends the session at the 7-day cap, however fresh the token", async () => {
    const response = await gate(
      "/",
      await seal(session({ signedInAt: Date.now() - MAX_SESSION_AGE_SECONDS * 1000 - 1000 })),
    );

    expect(response.status).toBe(303);
    expect(clearsSession(response)).toBe(true);
    expect(callsTo("https://github.com/login/oauth/access_token")).toEqual([]);
    expect(revokedTokens()).toEqual(["ghu_madeUpAccessToken"]);
  });

  it("refuses every request when sign-in is not configured", async () => {
    vi.stubEnv("SESSION_SECRET", "");
    const response = await gate("/");

    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("requireUser()", () => {
  /**
   * Loads `requireUser` afresh, so React's `cache` cannot carry a result between tests.
   * @returns The helper.
   */
  const loadRequireUser = async () => {
    vi.resetModules();
    return (await import("@/lib/auth/viewer")).requireUser;
  };

  it("returns the signed-in user without any token", async () => {
    cookieStore.sessionCookie = await seal(session());
    const user = await (await loadRequireUser())();

    expect(user).toEqual({
      id: ALLOWED_ID,
      login: "allowed-user",
      avatarUrl: `https://avatars.githubusercontent.com/u/${ALLOWED_ID}?s=80`,
    });
  });

  it("hands the access token to server code, and redirects like requireUser without a session", async () => {
    vi.resetModules();
    const { requireAccessToken } = await import("@/lib/auth/viewer");

    cookieStore.sessionCookie = await seal(session());
    expect(await requireAccessToken()).toBe("ghu_madeUpAccessToken");

    vi.resetModules();
    const fresh = (await import("@/lib/auth/viewer")).requireAccessToken;
    cookieStore.sessionCookie = await seal(session({ userId: OTHER_ID }));
    await expect(fresh()).rejects.toThrow("redirect:/auth/login");
  });

  it.each<[string, () => Promise<string | undefined>]>([
    ["no session", async () => undefined],
    ["a user outside the allowlist", () => seal(session({ userId: OTHER_ID }))],
    ["an expired access token", () => seal(session({ accessTokenExpiresAt: Date.now() - 1 }))],
    [
      "a session past the 7-day cap",
      () => seal(session({ signedInAt: Date.now() - MAX_SESSION_AGE_SECONDS * 1000 - 1000 })),
    ],
  ])("redirects to sign-in for %s", async (_, makeCookie) => {
    cookieStore.sessionCookie = await makeCookie();
    const requireUser = await loadRequireUser();

    await expect(requireUser()).rejects.toThrow("redirect:/auth/login");
  });
});
