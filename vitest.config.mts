/**
 * @file Vitest configuration. Tests run in Node, with the same `@/` import alias as the app. A test file that needs a DOM asks for one with a `@vitest-environment happy-dom` comment at its top.
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.join(dirname, "src"),
      // `server-only` is not a real dependency. Next aliases it at build time to an empty
      // module for server code, so point at that same stub to let tests import server modules.
      "server-only": path.join(dirname, "node_modules/next/dist/compiled/server-only/empty.js"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.mjs"],
  },
});
