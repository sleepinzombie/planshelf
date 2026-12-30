/**
 * @file Checks one response against what its route should send: the status, the redirect, the body, and
 * the security headers every response carries.
 */

import {
  CACHE_DIRECTIVES,
  CSP_DIRECTIVES,
  DISABLED_FEATURES,
  EXACT_HEADERS,
  INDEXABLE,
  SESSION_COOKIE,
} from "./expected.mjs";

/** @typedef {import("./routes.mjs").Route} Route */

/**
 * Pulls the nonce out of a Content Security Policy.
 * @param {string} policy - The header value.
 * @returns {string | undefined} The nonce, or undefined when there is none.
 * @example
 * nonceOf("script-src 'nonce-abc='"); // "abc="
 */
export const nonceOf = (policy) => /'nonce-([^']+)'/.exec(policy)?.[1];

/**
 * Checks one response against what its route should send.
 * @param {Route} route - The route that was requested.
 * @param {Response} response - The response, with its redirect not followed.
 * @param {string} body - The response body as text.
 * @returns {string[]} What is wrong, one message per problem. Empty when the response is fine.
 * @example
 * checkRoute(ROUTES[2], new Response("Sign in", { status: 401 }), "Sign in"); // [...]
 */
export const checkRoute = (route, response, body) => {
  /** @type {string[]} */
  const problems = [];
  if (response.status !== route.status) {
    problems.push(`status is ${response.status}, expected ${route.status}`);
  }
  if (route.location && !route.location.test(response.headers.get("location") ?? "")) {
    problems.push(`location is "${response.headers.get("location")}"`);
  }
  if (route.body !== "html" && route.body !== "any" && /<[a-z!]/i.test(body)) {
    problems.push("body contains HTML");
  }
  if (route.bodyIncludes && !body.includes(route.bodyIncludes)) {
    problems.push(`body does not contain "${route.bodyIncludes}"`);
  }

  const headers = route.indexable ? { ...EXACT_HEADERS, "x-robots-tag": INDEXABLE } : EXACT_HEADERS;
  for (const [name, expected] of Object.entries(headers)) {
    const actual = response.headers.get(name);
    if (actual !== expected) {
      problems.push(`${name} is ${actual === null ? "missing" : `"${actual}"`}`);
    }
  }
  const cacheControl = (response.headers.get("cache-control") ?? "")
    .split(",")
    .map((directive) => directive.trim().toLowerCase());
  for (const directive of CACHE_DIRECTIVES) {
    if (!cacheControl.includes(directive)) {
      problems.push(`cache-control lacks ${directive}: "${response.headers.get("cache-control")}"`);
    }
  }
  const permissions = response.headers.get("permissions-policy") ?? "";
  for (const feature of DISABLED_FEATURES) {
    if (!permissions.includes(feature)) {
      problems.push(`permissions-policy does not switch off ${feature}`);
    }
  }

  const policy = response.headers.get("content-security-policy");
  if (route.csp) {
    const nonce = policy ? nonceOf(policy) : undefined;
    if (!policy) {
      problems.push("content-security-policy is missing");
    } else {
      for (const directive of CSP_DIRECTIVES) {
        if (!policy.includes(directive)) {
          problems.push(`content-security-policy lacks ${directive}`);
        }
      }
      if (!nonce) {
        problems.push("content-security-policy has no nonce");
      } else if (route.body === "html" && !body.includes(`nonce="${nonce}"`)) {
        problems.push("the page does not use the policy's nonce");
      }
    }
  }
  if (route.policy !== undefined && policy !== route.policy) {
    problems.push(`content-security-policy is ${policy === null ? "missing" : `"${policy}"`}`);
  }
  if (route.clearsSession) {
    const cleared = response.headers
      .getSetCookie()
      .some((cookie) => cookie.startsWith(`${SESSION_COOKIE}=;`) && /max-age=0/i.test(cookie));
    if (!cleared) {
      problems.push("the session cookie is not cleared");
    }
  }
  return problems;
};
