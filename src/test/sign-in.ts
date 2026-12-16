/**
 * @file A fake GitHub and the cookie handling the tests of the sign-in routes share. Cookies are
 * carried from one response to the next request the way a browser would, so the tests exercise
 * the real sealed cookies rather than stand-ins. Importing this module sets the environment and a
 * fake `fetch` before each test, and checks after each one that no log line holds a token.
 */

import { afterEach, beforeEach, expect, vi } from "vitest";

import { GET as callback } from "@/app/auth/callback/route";
import { GET as login } from "@/app/auth/login/route";

export const ORIGIN = "https://planshelf.example";
export const ALLOWED_ID = 1001;
export const OTHER_ID = 2002;
export const ACCESS_TOKEN = "ghu_madeUpAccessToken";
export const REFRESH_TOKEN = "ghr_madeUpRefreshToken";

/**
 * The access token the fake GitHub issues on its nth exchange.
 * @param n - Which exchange, counting from 1.
 * @returns The made-up token.
 */
export const tokenNumber = (n: number) => `${ACCESS_TOKEN}${n}`;

/** What the fake GitHub answers, changed per test. */
export type FakeGitHub = {
  tokenResponse: Record<string, unknown>;
  user: { id: number; login: string } | null;
};

export let github: FakeGitHub;

// Each token exchange issues a new access token, numbered from 1, so tests can tell them apart.
let issued = 0;

export let fetchMock: ReturnType<typeof vi.fn>;

export let errorLog: ReturnType<typeof vi.spyOn>;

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
export const nextCookies = (response: Response, previous = new Map<string, string>()) => {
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
export const cookieHeader = (jar: Map<string, string>) =>
  [...jar].map(([name, value]) => `${name}=${value}`).join("; ");

/**
 * Finds the `Set-Cookie` header for one cookie.
 * @param response - A response from one of the routes.
 * @param name - The cookie name.
 * @returns The header, or undefined.
 */
export const setCookieFor = (response: Response, name: string) =>
  response.headers.getSetCookie().find((header) => header.startsWith(`${name}=`));

/**
 * Starts sign-in and returns what GitHub would see and what the browser keeps.
 * @param returnTo - The `returnTo` query parameter, if any.
 * @returns The login response, the authorisation URL and the browser's cookies.
 */
export const startLogin = async (returnTo?: string) => {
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
export const returnFromGitHub = (jar: Map<string, string>, params: Record<string, string>) =>
  callback(
    new Request(`${ORIGIN}/auth/callback?${new URLSearchParams(params)}`, {
      headers: { cookie: cookieHeader(jar) },
    }),
  );

/**
 * Runs a whole successful sign-in.
 * @returns The callback response and the browser's cookies afterwards.
 */
export const signIn = async () => {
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
export const revokedTokens = () =>
  callsTo("https://api.github.com/applications/").map(
    ([, init]) => JSON.parse(String(init?.body)).access_token,
  );

/**
 * The calls made to one GitHub endpoint.
 * @param prefix - Start of the endpoint URL.
 * @returns The matching `fetch` calls.
 */
export const callsTo = (prefix: string) =>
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
