/**
 * @file Tests for the smoke script's checks, run against made-up responses. The requests
 * themselves are exercised by running the script against a real server.
 */

import { describe, expect, it } from "vitest";

import { ROUTES, checkRoute, nonceOf, parseArgs, runSmoke } from "./smoke.mjs";

const POLICY =
  "default-src 'self'; script-src 'self' 'nonce-abc=' 'strict-dynamic'; object-src 'none'; " +
  "base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/**
 * Headers a correct response carries.
 * @returns {Headers} A fresh headers object.
 */
const goodHeaders = () =>
  new Headers({
    "strict-transport-security": "max-age=63072000; includeSubDomains",
    "referrer-policy": "no-referrer",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "cross-origin-opener-policy": "same-origin",
    "cross-origin-resource-policy": "same-origin",
    "x-robots-tag": "noindex, nofollow",
    "cache-control": "private, no-store",
    "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "content-security-policy": POLICY,
  });

const api = ROUTES.find((route) => route.name === "API");
const signedOut = ROUTES.find((route) => route.name === "signed-out page");

describe("checkRoute", () => {
  it("accepts a correct response", () => {
    const response = new Response("Sign in", { status: 401, headers: goodHeaders() });

    expect(checkRoute(api, response, "Sign in")).toEqual([]);
  });

  it("reports a wrong status, a missing header and a weakened one", () => {
    const headers = goodHeaders();
    headers.delete("x-frame-options");
    headers.set("cache-control", "public, max-age=60");
    headers.set("content-security-policy", POLICY.replace("object-src 'none'; ", ""));
    const problems = checkRoute(api, new Response("", { status: 200, headers }), "");

    expect(problems).toEqual([
      "status is 200, expected 401",
      "x-frame-options is missing",
      'cache-control lacks private: "public, max-age=60"',
      'cache-control lacks no-store: "public, max-age=60"',
      "content-security-policy lacks object-src 'none'",
    ]);
  });

  it("accepts the stricter Cache-Control that Next.js sets on a page, and refuses a weaker one", () => {
    const strict = goodHeaders();
    strict.set("cache-control", "private, no-cache, no-store, max-age=0, must-revalidate");
    const weak = goodHeaders();
    weak.set("cache-control", "private, max-age=60");

    expect(checkRoute(api, new Response("", { status: 401, headers: strict }), "")).toEqual([]);
    expect(checkRoute(api, new Response("", { status: 401, headers: weak }), "")).toEqual([
      'cache-control lacks no-store: "private, max-age=60"',
    ]);
  });

  it("refuses page content where an anonymous visitor should get none", () => {
    const response = new Response("<html></html>", { status: 401, headers: goodHeaders() });

    expect(checkRoute(api, response, "<html></html>")).toEqual(["body contains HTML"]);
  });

  it("wants a page to carry the nonce its policy names", () => {
    const html = '<main>Sign in with GitHub</main><script nonce="other="></script>';
    const response = new Response(html, { status: 200, headers: goodHeaders() });

    expect(checkRoute(signedOut, response, html)).toEqual([
      "the page does not use the policy's nonce",
    ]);
  });
});

describe("an image route with a policy of its own", () => {
  const image = ROUTES.find((route) => route.name === "image of the repository");
  const sandbox = "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox";

  it("accepts the exact policy, and refuses the page policy or none", () => {
    const good = goodHeaders();
    good.set("content-security-policy", sandbox);
    const page = goodHeaders();
    const none = goodHeaders();
    none.delete("content-security-policy");

    expect(checkRoute(image, new Response("", { status: 401, headers: good }), "")).toEqual([]);
    expect(checkRoute(image, new Response("", { status: 401, headers: page }), "")[0]).toMatch(
      /^content-security-policy is "default-src 'self'/,
    );
    expect(checkRoute(image, new Response("", { status: 401, headers: none }), "")).toEqual([
      "content-security-policy is missing",
    ]);
  });
});

describe("runSmoke", () => {
  it("reports a nonce that two responses share, and a server that cannot be reached", async () => {
    /**
     * Answers every request with the same server error and the same nonce.
     * @returns {Promise<Response>} The response.
     */
    const served = async () => new Response("", { status: 500, headers: goodHeaders() });
    const failures = await runSmoke("http://localhost:1", served);
    const reused = failures.filter((failure) =>
      failure.problems.some((problem) => problem.startsWith("reuses the nonce")),
    );

    expect(reused.length).toBeGreaterThan(0);

    /**
     * Fails the way a server that is down does.
     * @returns {Promise<Response>} Never resolves.
     */
    const unreachable = async () => {
      throw new Error("connection refused");
    };
    const down = await runSmoke("http://localhost:1", unreachable);
    expect(down).toHaveLength(ROUTES.length);
    expect(down[0].problems).toEqual(["request failed: connection refused"]);
  });
});

describe("the editor's routes", () => {
  it("are requested without a session, and the saves are sent as a POST with an action header", () => {
    const names = ROUTES.map((route) => route.name);
    for (const name of [
      "editor page",
      "new entry page",
      "save from the editor",
      "save from the new entry page",
    ]) {
      expect(names).toContain(name);
    }
    for (const route of ROUTES.filter((candidate) => candidate.name.startsWith("save from"))) {
      expect(route.method).toBe("POST");
      expect(route.headers["next-action"]).toMatch(/^[0-9a-f]{42}$/);
      expect(route.status).toBe(303);
    }
  });

  it("send their method and body, and fail when a save is answered with anything but a redirect to sign-in", async () => {
    /** @type {{ method: string | undefined, body: string | undefined }[]} */
    const seen = [];
    /**
     * Answers like a server that lets a save through.
     * @param {string | URL | Request} input - The address.
     * @param {RequestInit} [init] - The request options.
     * @returns {Promise<Response>} A page that was not refused.
     */
    const lenient = async (input, init) => {
      seen.push({ method: init?.method, body: init?.body });
      return new Response("", { status: 200, headers: goodHeaders() });
    };
    const failures = await runSmoke("http://localhost:1", lenient);

    expect(seen.filter((request) => request.method === "POST")).toHaveLength(2);
    expect(
      seen.filter((request) => request.method === "POST").every((request) => request.body === "[]"),
    ).toBe(true);
    expect(failures.map((failure) => failure.route.name)).toEqual(
      expect.arrayContaining(["save from the editor", "save from the new entry page"]),
    );
  });
});

describe("parseArgs and nonceOf", () => {
  it("reads the origin and the wait, and refuses anything else", () => {
    expect(parseArgs(["http://localhost:3000"])).toEqual({
      baseUrl: "http://localhost:3000",
      wait: 0,
    });
    expect(parseArgs(["https://example.com", "--wait", "30"]).wait).toBe(30);
    for (const args of [
      [],
      ["example.com"],
      ["https://example.com", "--wait"],
      ["https://a.b/c"],
    ]) {
      expect(() => parseArgs(args)).toThrow(/Usage: node scripts\/ci\/smoke\/smoke.mjs/);
    }
    expect(nonceOf("script-src 'nonce-xyz=='")).toBe("xyz==");
    expect(nonceOf("default-src 'self'")).toBeUndefined();
  });
});
