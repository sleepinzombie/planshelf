/**
 * @file Playwright's configuration for the end-to-end tests. They run a production build (run
 * `bun run build` first) with a fake GitHub loaded into the server, so they need no account, no
 * secret and no network. One worker, because the tests share the one made-up repository.
 *
 * Two servers run the same build: one as a deployment is by default, and one with the public home
 * page on, which only the `site` tests use.
 */

import os from "node:os";
import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const SITE_PORT = 3211;
const PRELOAD = path.join(__dirname, "e2e/fake-github/preload.mjs");

/** The tests of the public home page, which need a server that has it on. */
const SITE_TESTS = "site.spec.ts";

// The server and the tests are different processes, so both are told where the fake repository is.
process.env.E2E_GITHUB_STATE ??= path.join(os.tmpdir(), "planshelf-e2e", "repository.json");

/**
 * A server running the built app, with the fake GitHub loaded into it and made-up settings.
 * @param port - The port to listen on.
 * @param env - Settings beyond the ones every server has.
 * @returns The server, for Playwright to start.
 */
const server = (port: number, env: Record<string, string> = {}) => ({
  // Started with Node directly, so the fake is loaded before Next.js is.
  command: `node --import ${PRELOAD} node_modules/next/dist/bin/next start -p ${port}`,
  url: `http://localhost:${port}/robots.txt`,
  reuseExistingServer: false,
  env: {
    NEXT_TELEMETRY_DISABLED: "1",
    E2E_GITHUB_STATE: process.env.E2E_GITHUB_STATE as string,
    GITHUB_APP_CLIENT_ID: "e2e-client-id",
    GITHUB_APP_CLIENT_SECRET: "e2e-client-secret",
    SESSION_SECRET: "e2e-session-secret-with-at-least-32-characters",
    ALLOWED_GITHUB_USER_IDS: "1001",
    PLANS_REPO_OWNER: "example-owner",
    PLANS_REPO_NAME: "example-plans",
    PLANS_COMMIT_NAME: "Example Committer",
    PLANS_COMMIT_EMAIL: "committer@example.test",
    PLANS_TIMEZONE: "UTC",
    APP_ORIGIN: `http://localhost:${port}`,
    // Set even when off, so a developer's own `.env.local` cannot turn the page on in the tests.
    PUBLIC_SITE: "",
    ...env,
  },
});

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] },
  },
  projects: [
    { name: "app", testIgnore: SITE_TESTS, use: { baseURL: `http://localhost:${PORT}` } },
    { name: "site", testMatch: SITE_TESTS, use: { baseURL: `http://localhost:${SITE_PORT}` } },
  ],
  webServer: [server(PORT), server(SITE_PORT, { PUBLIC_SITE: "on" })],
});
