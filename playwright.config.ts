/**
 * @file Playwright's configuration for the end-to-end tests. They run a production build (run
 * `bun run build` first) with a fake GitHub loaded into the server, so they need no account, no
 * secret and no network. One worker, because the tests share the one made-up repository.
 */

import os from "node:os";
import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const PORT = 3210;
const ORIGIN = `http://localhost:${PORT}`;
const PRELOAD = path.join(__dirname, "e2e/fake-github/preload.mjs");

// The server and the tests are different processes, so both are told where the fake repository is.
process.env.E2E_GITHUB_STATE ??= path.join(os.tmpdir(), "planshelf-e2e", "repository.json");

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: ORIGIN,
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 800 },
    launchOptions: { args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"] },
  },
  webServer: {
    // Started with Node directly, so the fake is loaded before Next.js is.
    command: `node --import ${PRELOAD} node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `${ORIGIN}/robots.txt`,
    reuseExistingServer: false,
    env: {
      NEXT_TELEMETRY_DISABLED: "1",
      E2E_GITHUB_STATE: process.env.E2E_GITHUB_STATE,
      GITHUB_APP_CLIENT_ID: "e2e-client-id",
      GITHUB_APP_CLIENT_SECRET: "e2e-client-secret",
      SESSION_SECRET: "e2e-session-secret-with-at-least-32-characters",
      ALLOWED_GITHUB_USER_IDS: "1001",
      PLANS_REPO_OWNER: "example-owner",
      PLANS_REPO_NAME: "example-plans",
      PLANS_COMMIT_NAME: "Example Committer",
      PLANS_COMMIT_EMAIL: "committer@example.test",
      PLANS_TIMEZONE: "UTC",
      APP_ORIGIN: ORIGIN,
    },
  },
});
