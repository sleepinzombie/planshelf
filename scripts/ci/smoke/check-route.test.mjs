/**
 * @file Tests for checking one response, run against made-up responses.
 */

import { describe, expect, it } from "vitest";

import { checkRoute, nonceOf } from "./check-route.mjs";
import { ROUTES, routesFor } from "./routes.mjs";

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

  it("lets search engines list the public home page and nothing else", () => {
    const home = routesFor(true).find((route) => route.name === "home page");
    const html = '<a>Set up your own</a><script nonce="abc="></script>';
    const listed = goodHeaders();
    listed.set("x-robots-tag", "index, follow");

    expect(checkRoute(home, new Response(html, { headers: listed }), html)).toEqual([]);
    expect(checkRoute(home, new Response(html, { headers: goodHeaders() }), html)).toEqual([
      'x-robots-tag is "noindex, nofollow"',
    ]);
    expect(checkRoute(api, new Response("", { status: 401, headers: listed }), "")).toEqual([
      'x-robots-tag is "index, follow"',
    ]);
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

describe("nonceOf", () => {
  it("pulls the nonce out of a policy, and says when there is none", () => {
    expect(nonceOf("script-src 'nonce-xyz=='")).toBe("xyz==");
    expect(nonceOf("default-src 'self'")).toBeUndefined();
  });
});
