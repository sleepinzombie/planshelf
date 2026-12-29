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

import { checkRoute, nonceOf } from "./check-route.mjs";
import { ROUTES, routesFor } from "./routes.mjs";

/** @typedef {import("./routes.mjs").Route} Route */

/** Exit code when every check passes. */
export const EXIT_OK = 0;
/** Exit code when a check fails or the server cannot be reached. */
export const EXIT_FAILED = 1;

/**
 * Requests every route and collects what is wrong.
 * @param {string} baseUrl - The origin to test, such as `http://localhost:3000`.
 * @param {typeof fetch} [fetchImpl] - The `fetch` to use. Defaults to the global one.
 * @param {readonly Route[]} [routes] - The routes to request. Defaults to those of a deployment
 * with the public home page off.
 * @returns {Promise<{ route: Route, problems: string[] }[]>} One entry per route that has
 * problems, including a nonce that an earlier response already used.
 * @example
 * const failures = await runSmoke("http://localhost:3000");
 */
export const runSmoke = async (baseUrl, fetchImpl = fetch, routes = ROUTES) => {
  /** @type {{ route: Route, problems: string[] }[]} */
  const failures = [];
  /** @type {Map<string, string>} */
  const nonces = new Map();
  for (const route of routes) {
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
 * @returns {{ baseUrl: string, wait: number, site: boolean }} The origin to test, how long to wait
 * for it and whether it shows the public home page.
 * @example
 * parseArgs(["http://localhost:3000", "--site"]); // { baseUrl: "http://localhost:3000", wait: 0, site: true }
 */
export const parseArgs = (args) => {
  const usage = "Usage: node scripts/ci/smoke/smoke.mjs <origin> [--wait <seconds>] [--site]";
  const [baseUrl, ...rest] = args;
  if (!baseUrl || !/^https?:\/\/[^/]+\/?$/.test(baseUrl)) {
    throw new Error(usage);
  }
  let wait = 0;
  let site = false;
  for (let index = 0; index < rest.length; index += 1) {
    if (rest[index] === "--site") {
      site = true;
    } else if (rest[index] === "--wait" && /^\d+$/.test(rest[index + 1] ?? "")) {
      wait = Number(rest[index + 1]);
      index += 1;
    } else {
      throw new Error(usage);
    }
  }
  return { baseUrl, wait, site };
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
  const routes = routesFor(options.site);
  const failures = await runSmoke(options.baseUrl, fetch, routes);
  for (const route of routes) {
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
