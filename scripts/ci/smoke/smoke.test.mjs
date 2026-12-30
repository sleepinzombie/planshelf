/**
 * @file Tests for the smoke test's runner and its command line, run against a made-up server. The
 * requests themselves are exercised by running the script against a real server.
 */

import { describe, expect, it } from "vitest";

import { ROUTES, routesFor } from "./routes.mjs";
import { parseArgs, runSmoke } from "./smoke.mjs";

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

describe("routesFor", () => {
  it("expects the public page where the home page redirected, and robots to allow it", () => {
    const changed = routesFor(true).filter((route, index) => route !== ROUTES[index]);

    expect(changed.map((route) => [route.name, route.status, route.location])).toEqual([
      ["home page", 200, undefined],
      ["cookie that does not unseal", 200, undefined],
      ["robots.txt", 200, undefined],
    ]);
    expect(routesFor(false)).toEqual(ROUTES);
  });
});

describe("parseArgs", () => {
  it("reads the origin and the wait, and refuses anything else", () => {
    expect(parseArgs(["http://localhost:3000"])).toEqual({
      baseUrl: "http://localhost:3000",
      wait: 0,
      site: false,
    });
    expect(parseArgs(["http://localhost:3000", "--site", "--wait", "5"])).toMatchObject({
      wait: 5,
      site: true,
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
  });
});
