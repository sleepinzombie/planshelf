/**
 * @file The routes the smoke test requests, each with what a stranger must get back. Every route is
 * requested without a session, so a correct deployment answers each one with a redirect, a refusal or
 * a page that shows nothing private, and never with page content. A deployment with the public home
 * page on answers some of them differently, which `routesFor` covers.
 */

import { SESSION_COOKIE } from "./expected.mjs";

/**
 * @typedef {object} Route
 * @property {string} name - What the route is, for the report.
 * @property {string} path - Path and query string to request.
 * @property {number} status - The expected status.
 * @property {RegExp} [location] - What the `Location` header must match, for a redirect.
 * @property {"none" | "text" | "html"} body - `none` or `text` means the body holds no HTML.
 * @property {string} [bodyIncludes] - Text the body must contain.
 * @property {boolean} csp - Whether the response must carry the Content Security Policy of a page.
 * @property {string} [policy] - A different policy, written out in full, that the response must carry
 * instead, such as the one the images from the repository get.
 * @property {string} [method] - The request's method. Defaults to GET.
 * @property {string} [requestBody] - The body to send with it, for a method that has one.
 * @property {Record<string, string>} [headers] - Request headers to send.
 * @property {boolean} [clearsSession] - Whether the response must clear the session cookie.
 * @property {boolean} [indexable] - Whether search engines may list the response. Only the public home
 * page may be.
 */

/** @type {readonly Route[]} */
export const ROUTES = [
  {
    name: "home page",
    path: "/",
    status: 303,
    location: /^(?:https?:\/\/[^/]+)?\/auth\/login\?returnTo=%2F$/,
    body: "text",
    csp: true,
  },
  {
    name: "deep link keeps its path",
    path: "/some/page?x=1",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fsome%2Fpage%3Fx%3D1$/,
    body: "text",
    csp: true,
  },
  {
    name: "list page with filters",
    path: "/entries?project=example&status=all",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fentries%3Fproject%3Dexample%26status%3Dall$/,
    body: "text",
    csp: true,
  },
  {
    name: "document page",
    path: "/view/plans/example/2026-01-01-example.md",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fview%2Fplans%2Fexample%2F2026-01-01-example\.md$/,
    body: "text",
    csp: true,
  },
  {
    name: "editor page",
    path: "/edit/plans/example/2026-01-01-example.md",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fedit%2Fplans%2Fexample%2F2026-01-01-example\.md$/,
    body: "text",
    csp: true,
  },
  {
    name: "new entry page",
    path: "/new",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fnew$/,
    body: "text",
    csp: true,
  },
  {
    // What a save from the editor sends. With no session the gate turns it away before the action runs.
    name: "save from the editor",
    method: "POST",
    path: "/edit/plans/example/2026-01-01-example.md",
    headers: {
      "next-action": "00aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "content-type": "text/plain;charset=UTF-8",
    },
    requestBody: "[]",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fedit%2Fplans%2Fexample%2F2026-01-01-example\.md$/,
    body: "text",
    csp: true,
  },
  {
    name: "save from the new entry page",
    method: "POST",
    path: "/new",
    headers: {
      "next-action": "00aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "content-type": "text/plain;charset=UTF-8",
    },
    requestBody: "[]",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fnew$/,
    body: "text",
    csp: true,
  },
  {
    name: "conventions page",
    path: "/conventions",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fconventions$/,
    body: "text",
    csp: true,
  },
  {
    name: "settings page",
    path: "/settings",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fsettings$/,
    body: "text",
    csp: true,
  },
  {
    name: "changelog page",
    path: "/changelog",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fchangelog$/,
    body: "text",
    csp: true,
  },
  {
    name: "search page",
    path: "/search?q=example",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fsearch%3Fq%3Dexample$/,
    body: "text",
    csp: true,
  },
  {
    name: "drift page",
    path: "/drift",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fdrift$/,
    body: "text",
    csp: true,
  },
  {
    name: "history page",
    path: "/history/plans/example/2026-01-01-example.md",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Fhistory%2Fplans%2Fexample%2F2026-01-01-example\.md$/,
    body: "text",
    csp: true,
  },
  {
    name: "earlier version page",
    path: "/version/plans/example/2026-01-01-example.md?at=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    status: 303,
    location:
      /\/auth\/login\?returnTo=%2Fversion%2Fplans%2Fexample%2F2026-01-01-example\.md%3Fat%3Daaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa$/,
    body: "text",
    csp: true,
  },
  {
    name: "comparison page",
    path: "/compare/plans/example/2026-01-01-example.md?from=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa&to=bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    status: 303,
    location:
      /\/auth\/login\?returnTo=%2Fcompare%2Fplans%2Fexample%2F2026-01-01-example\.md%3Ffrom%3Daaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa%26to%3Dbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb$/,
    body: "text",
    csp: true,
  },
  {
    name: "changes page",
    path: "/changes/plans/example/2026-01-01-example.md?since=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    status: 303,
    location:
      /\/auth\/login\?returnTo=%2Fchanges%2Fplans%2Fexample%2F2026-01-01-example\.md%3Fsince%3Daaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa$/,
    body: "text",
    csp: true,
  },
  {
    name: "log page",
    path: "/log/plans/example/2026-01-01-example.md",
    status: 303,
    location: /\/auth\/login\?returnTo=%2Flog%2Fplans%2Fexample%2F2026-01-01-example\.md$/,
    body: "text",
    csp: true,
  },
  { name: "API", path: "/api/anything", status: 401, body: "text", csp: true },
  { name: "head commit", path: "/api/head", status: 401, body: "text", csp: true },
  { name: "palette search", path: "/api/search?q=example", status: 401, body: "text", csp: true },
  {
    name: "image of the repository",
    path: "/api/files/assets/banner.svg",
    status: 401,
    body: "text",
    csp: false,
    policy: "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
  },
  {
    name: "cookie that does not unseal",
    path: "/",
    headers: { cookie: `${SESSION_COOKIE}=not-a-real-session` },
    status: 303,
    location: /\/auth\/login\?returnTo=%2F$/,
    body: "text",
    csp: true,
    clearsSession: true,
  },
  {
    name: "sign-in start",
    path: "/auth/login",
    status: 303,
    location: /^https:\/\/github\.com\/login\/oauth\/authorize\?/,
    body: "none",
    csp: true,
  },
  { name: "callback with no code", path: "/auth/callback", status: 400, body: "text", csp: true },
  { name: "sign-out by GET", path: "/auth/logout", status: 405, body: "none", csp: true },
  {
    name: "signed-out page",
    path: "/auth/signed-out",
    status: 200,
    body: "html",
    bodyIncludes: "Sign in with GitHub",
    csp: true,
  },
  {
    name: "robots.txt",
    path: "/robots.txt",
    status: 200,
    body: "text",
    bodyIncludes: "User-agent: *\nDisallow: /",
    csp: false,
  },
  { name: "favicon", path: "/favicon.ico", status: 200, body: "any", csp: false },
  {
    name: "public page by its route",
    path: "/welcome",
    status: 307,
    location: /^(?:https?:\/\/[^/]+)?\/$/,
    body: "none",
    csp: true,
  },
];

/** The routes that answer with the public home page when a deployment has it on. */
const PUBLIC_PAGE_ROUTES = ["home page", "cookie that does not unseal"];

/**
 * The routes to check against a deployment.
 * @param {boolean} site - Whether it shows the public home page, as `PUBLIC_SITE=on` does.
 * @returns {readonly Route[]} Every route with what a stranger must get back from it.
 * @example
 * routesFor(true).find((route) => route.name === "home page")?.status; // 200
 */
export const routesFor = (site) =>
  ROUTES.map((route) => {
    if (site && route.name === "robots.txt") {
      return { ...route, bodyIncludes: "Allow: /$" };
    }
    if (!site || !PUBLIC_PAGE_ROUTES.includes(route.name)) {
      return route;
    }
    return {
      ...route,
      status: 200,
      location: undefined,
      body: "html",
      bodyIncludes: "Set up your own",
      indexable: true,
    };
  });
