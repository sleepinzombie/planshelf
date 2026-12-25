/**
 * @file Requests every route anonymously and checks the status, the body and the security
 * headers of each response. It is the check that a running copy of Planshelf, whether built in
 * CI or deployed to production, still refuses strangers and still sends its headers.
 *
 * Every route is requested without a session, so a correct deployment answers each one with a
 * redirect, a refusal or a page that shows nothing private, and never with page content. The
 * expected header values are written out here on their own, not read from the app's code, so
 * a mistake in the app's list cannot hide behind a copy of itself.
 *
 * Under `/auth/` the whole run makes four requests, well below the 20 a minute the production
 * rate limit allows, and the two posts to the editor pages are far below the limit on those.
 *
 * Run it from the repository root, against a server that is already up:
 *
 * ```sh
 * node scripts/ci/smoke/smoke.mjs http://localhost:3000
 * node scripts/ci/smoke/smoke.mjs https://production.example --wait 60
 * ```
 */

import { fileURLToPath } from "node:url";

/** Exit code when every check passes. */
export const EXIT_OK = 0;
/** Exit code when a check fails or the server cannot be reached. */
export const EXIT_FAILED = 1;

const SESSION_COOKIE = "__Host-planshelf-session";

/** Headers every response carries, with their exact values. */
const EXACT_HEADERS = {
  "strict-transport-security": "max-age=63072000; includeSubDomains",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  "x-robots-tag": "noindex, nofollow",
};

/**
 * Directives the Cache-Control header must contain. Next.js may add stricter ones of its own
 * on a page, and Vercel serves that header instead of the configured one, so the check looks
 * for these two, not for an exact value.
 */
const CACHE_DIRECTIVES = ["private", "no-store"];

/** Features the Permissions-Policy must switch off. */
const DISABLED_FEATURES = ["camera=()", "microphone=()", "geolocation=()", "payment=()"];

/** Directives the Content Security Policy must contain. */
const CSP_DIRECTIVES = [
  "default-src 'self'",
  "'strict-dynamic'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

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
    bodyIncludes: "Disallow: /",
    csp: false,
  },
  { name: "favicon", path: "/favicon.ico", status: 200, body: "any", csp: false },
];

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

  for (const [name, expected] of Object.entries(EXACT_HEADERS)) {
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

/**
 * Requests every route and collects what is wrong.
 * @param {string} baseUrl - The origin to test, such as `http://localhost:3000`.
 * @param {typeof fetch} [fetchImpl] - The `fetch` to use. Defaults to the global one.
 * @returns {Promise<{ route: Route, problems: string[] }[]>} One entry per route that has
 * problems, including a nonce that an earlier response already used.
 * @example
 * const failures = await runSmoke("http://localhost:3000");
 */
export const runSmoke = async (baseUrl, fetchImpl = fetch) => {
  /** @type {{ route: Route, problems: string[] }[]} */
  const failures = [];
  /** @type {Map<string, string>} */
  const nonces = new Map();
  for (const route of ROUTES) {
    let problems;
    try {
      const response = await fetchImpl(new URL(route.path, baseUrl), {
        method: route.method,
        body: route.requestBody,
        redirect: "manual",
        headers: route.headers,
        signal: AbortSignal.timeout(15_000),
      });
      const body = await response.text();
      problems = checkRoute(route, response, body);
      const nonce = nonceOf(response.headers.get("content-security-policy") ?? "");
      if (nonce) {
        const earlier = nonces.get(nonce);
        if (earlier) {
          problems.push(`reuses the nonce of "${earlier}"`);
        }
        nonces.set(nonce, route.name);
      }
    } catch (error) {
      problems = [`request failed: ${error instanceof Error ? error.message : String(error)}`];
    }
    if (problems.length > 0) {
      failures.push({ route, problems });
    }
  }
  return failures;
};

/**
 * Waits until the server answers at all, so a server that is still starting is not reported
 * as broken.
 * @param {string} baseUrl - The origin to wait for.
 * @param {number} seconds - How long to keep trying.
 * @returns {Promise<void>} Resolves once the server answers, or when the time is up.
 */
const waitForServer = async (baseUrl, seconds) => {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    try {
      await fetch(baseUrl, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
};

/**
 * Parses the command line.
 * @param {string[]} args - The arguments after the script name.
 * @returns {{ baseUrl: string, wait: number }} The origin to test and how long to wait for it.
 * @example
 * parseArgs(["http://localhost:3000", "--wait", "30"]); // { baseUrl: "http://localhost:3000", wait: 30 }
 */
export const parseArgs = (args) => {
  const usage = "Usage: node scripts/ci/smoke/smoke.mjs <origin> [--wait <seconds>]";
  const [baseUrl, flag, seconds] = args;
  if (!baseUrl || !/^https?:\/\/[^/]+\/?$/.test(baseUrl)) {
    throw new Error(usage);
  }
  if (flag === undefined) {
    return { baseUrl, wait: 0 };
  }
  if (flag !== "--wait" || !/^\d+$/.test(seconds ?? "") || args.length > 3) {
    throw new Error(usage);
  }
  return { baseUrl, wait: Number(seconds) };
};

/**
 * Runs the smoke test and prints the result.
 * @param {string[]} [args] - The arguments after the script name. Defaults to the process's.
 * @returns {Promise<number>} {@link EXIT_OK} or {@link EXIT_FAILED}.
 * @example
 * process.exitCode = await run(["http://localhost:3000"]);
 */
export const run = async (args = process.argv.slice(2)) => {
  let options;
  try {
    options = parseArgs(args);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return EXIT_FAILED;
  }
  await waitForServer(options.baseUrl, options.wait);
  const failures = await runSmoke(options.baseUrl);
  for (const route of ROUTES) {
    const failure = failures.find((entry) => entry.route === route);
    console.log(`${failure ? "FAIL" : "ok  "} ${route.name} (${route.path})`);
    for (const problem of failure?.problems ?? []) {
      console.log(`       ${problem}`);
    }
  }
  return failures.length === 0 ? EXIT_OK : EXIT_FAILED;
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await run();
}
